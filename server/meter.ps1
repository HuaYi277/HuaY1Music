# server/meter.ps1
# 采集 Windows 默认输出设备的实时音量峰值（0~1），约 30Hz 输出到 stdout。
# 用 Core Audio COM 接口 IAudioMeterInformation::GetPeakValue —— 鼓点/强拍越响，峰值越高。
# 必须用经典版 powershell.exe（Add-Type 编译内联 C#）。

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$code = @"
using System;
using System.Runtime.InteropServices;
namespace CoreAudioMeter {
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] public class MMDeviceEnumerator { }
  public enum EDataFlow { eRender, eCapture, eAll }
  public enum ERole { eConsole, eMultimedia, eCommunications }
  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDeviceEnumerator {
    int EnumAudioEndpoints(EDataFlow dataFlow, int dwStateMask, out IntPtr ppDevices);
    int GetDefaultAudioEndpoint(EDataFlow dataFlow, ERole role, out IMMDevice ppEndpoint);
  }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IMMDevice {
    int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
  }
  [Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IAudioMeterInformation {
    int GetPeakValue(out float pfPeak);
  }
  public static class Meter {
    static IAudioMeterInformation m;
    public static void Init() {
      var en = (IMMDeviceEnumerator)(new MMDeviceEnumerator());
      IMMDevice dev;
      en.GetDefaultAudioEndpoint(EDataFlow.eRender, ERole.eMultimedia, out dev);
      Guid iid = typeof(IAudioMeterInformation).GUID;
      object o;
      dev.Activate(ref iid, 1, IntPtr.Zero, out o);
      m = (IAudioMeterInformation)o;
    }
    public static float Peak() {
      if (m == null) Init();
      float p; m.GetPeakValue(out p); return p;
    }
    public static void Reset() { m = null; }
  }
}
"@

Add-Type -TypeDefinition $code -Language CSharp | Out-Null

while ($true) {
  try {
    $p = [CoreAudioMeter.Meter]::Peak()
    Write-Output ([math]::Round($p, 4))
  } catch {
    [CoreAudioMeter.Meter]::Reset()
    Write-Output 0
  }
  [Console]::Out.Flush()
  Start-Sleep -Milliseconds 33
}
