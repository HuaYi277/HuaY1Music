# server/smtc.ps1
# 读取/控制 Windows 系统媒体会话（SMTC）。波点音乐 / Spotify / 网易云 等都会注册到这里。
# 必须用经典版 powershell.exe 运行（WinRT 投影在 PowerShell 7 / pwsh 上不可用）。
#
# 两种模式：
#   无参数        -> 监视模式：每 500ms 输出一行 JSON 到 stdout
#   -Action xxx   -> 指令模式：执行一次 play/pause/playpause/next/prev 后退出

param([string]$Action = "", [long]$Position = -1)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null

# 加载 WinRT 类型
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]

# WinRT 的 IAsyncOperation 需要转成 .NET Task 才能同步等待
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and
    $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await($op, $resultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($resultType)
    $task = $asTask.Invoke($null, @($op))
    $task.Wait(-1) | Out-Null
    $task.Result
}

function Get-Manager {
    Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
}

# ---------------- 指令模式 ----------------
if ($Action -ne "") {
    try {
        $mgr = Get-Manager
        $s = $mgr.GetCurrentSession()
        if ($null -ne $s) {
            switch ($Action) {
                'play'      { $null = Await ($s.TryPlayAsync()) ([bool]) }
                'pause'     { $null = Await ($s.TryPauseAsync()) ([bool]) }
                'playpause' { $null = Await ($s.TryTogglePlayPauseAsync()) ([bool]) }
                'next'      { $null = Await ($s.TrySkipNextAsync()) ([bool]) }
                'prev'      { $null = Await ($s.TrySkipPreviousAsync()) ([bool]) }
                'seek'      {
                    if ($Position -ge 0) {
                        # SMTC 位置单位为 100 纳秒 tick：毫秒 * 10000
                        $ticks = [int64]$Position * 10000
                        $null = Await ($s.TryChangePlaybackPositionAsync($ticks)) ([bool])
                    }
                }
            }
        }
    } catch {}
    exit 0
}

# ---------------- 监视模式 ----------------
function Emit($obj) {
    Write-Output ($obj | ConvertTo-Json -Compress -Depth 4)
    [Console]::Out.Flush()
}

$mgr = $null
$lastId = ""

while ($true) {
    try {
        if ($null -eq $mgr) { $mgr = Get-Manager }
        $s = $mgr.GetCurrentSession()

        if ($null -eq $s) {
            $lastId = ""
            Emit @{ type = 'state'; hasSession = $false }
        }
        else {
            $media = $null
            try { $media = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties]) } catch {}
            $timeline = $s.GetTimelineProperties()
            $playback = $s.GetPlaybackInfo()

            $statusNum = [int]$playback.PlaybackStatus
            $status = switch ($statusNum) { 4 { 'playing' } 5 { 'paused' } 3 { 'stopped' } default { 'none' } }

            $canSeek = $false
            try { $canSeek = [bool]$playback.Controls.IsPlaybackPositionEnabled } catch {}

            $title  = if ($media) { [string]$media.Title } else { "" }
            $artist = if ($media) { [string]$media.Artist } else { "" }
            $album  = if ($media) { [string]$media.AlbumTitle } else { "" }

            $posMs = [int64]$timeline.Position.TotalMilliseconds
            $durMs = [int64]$timeline.EndTime.TotalMilliseconds

            # 播放中：用 LastUpdatedTime 推算实时进度
            if ($status -eq 'playing') {
                $elapsed = ([DateTimeOffset]::Now - $timeline.LastUpdatedTime).TotalMilliseconds
                if ($elapsed -gt 0 -and $elapsed -lt 60000) { $posMs = $posMs + [int64]$elapsed }
            }
            if ($durMs -gt 0 -and $posMs -gt $durMs) { $posMs = $durMs }
            if ($posMs -lt 0) { $posMs = 0 }

            $id = "$title|$artist|$album"

            Emit @{
                type = 'state'; hasSession = $true; status = $status;
                title = $title; artist = $artist; album = $album;
                position = $posMs; duration = $durMs; trackId = $id;
                canSeek = $canSeek;
                app = [string]$s.SourceAppUserModelId
            }

            # 换歌才取封面（避免每帧解码大图）
            if ($id -ne $lastId -and $media) {
                $lastId = $id
                $coverData = ""
                try {
                    $ref = $media.Thumbnail
                    if ($null -ne $ref) {
                        $stream = Await ($ref.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
                        $size = [uint32]$stream.Size
                        if ($size -gt 0) {
                            $reader = [Windows.Storage.Streams.DataReader]::new($stream)
                            $null = Await ($reader.LoadAsync($size)) ([uint32])
                            $bytes = New-Object byte[] $size
                            $reader.ReadBytes($bytes)
                            $mime = if ($bytes.Length -ge 2 -and $bytes[0] -eq 0x89) { "image/png" } else { "image/jpeg" }
                            $coverData = "data:$mime;base64," + [Convert]::ToBase64String($bytes)
                        }
                    }
                } catch {}
                Emit @{ type = 'cover'; trackId = $id; data = $coverData }
            }
        }
    }
    catch {
        # 会话失效等异常：重置 manager 下个循环重连
        $mgr = $null
        Emit @{ type = 'state'; hasSession = $false }
    }

    Start-Sleep -Milliseconds 500
}
