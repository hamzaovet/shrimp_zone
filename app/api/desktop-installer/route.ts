import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin || process.env.NEXT_PUBLIC_APP_URL || "https://shrimp-zone.vercel.app";
  const cleanOrigin = origin.replace(/\/+$/, "");

  const target = req.nextUrl.searchParams.get("target") || "admin";
  const pathMap: Record<string, string> = {
    landing: "/",
    order: "/order",
    delivery: "/delivery",
    waiter: "/waiter",
    kds: "/kds",
    pos: "/pos",
    card: "/card",
    admin: "/admin",
  };
  const urlPath = pathMap[target] || "/admin";
  const title = `Shrimp Zone ${target.toUpperCase()}`;

  const psScript = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$ws = New-Object -ComObject WScript.Shell
$d = [Environment]::GetFolderPath('Desktop')
$p = [Environment]::GetFolderPath('Programs')
$browser = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
if (-not (Test-Path $browser)) { $browser = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe' }
if (-not (Test-Path $browser)) { $browser = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' }
if (-not (Test-Path $browser)) { $browser = 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe' }
$dirApp = Join-Path $env:LOCALAPPDATA 'ShrimpZoneStandalone'
New-Item -ItemType Directory -Force -Path $dirApp | Out-Null
$icoApp = Join-Path $dirApp 'shrimp.ico'
try { Invoke-WebRequest -Uri '${cleanOrigin}/shrimp.ico' -OutFile $icoApp -UseBasicParsing } catch {}
$url = '${cleanOrigin}${urlPath}'
foreach ($folder in @($d, $p)) {
  $lnk = $ws.CreateShortcut((Join-Path $folder ('${title}.lnk')))
  if ($browser -and (Test-Path $browser)) {
    $lnk.TargetPath = $browser
    $lnk.Arguments = '--app=' + $url + ' --start-maximized'
  } else { $lnk.TargetPath = $url }
  if (Test-Path $icoApp) { $lnk.IconLocation = $icoApp + ',0' }
  $lnk.Save()
}
if ($browser -and (Test-Path $browser)) { Start-Process $browser -ArgumentList ('--app=' + $url + ' --start-maximized') }
`;

  const encoded = Buffer.from(psScript, "utf16le").toString("base64");
  const batContent = [
    "@echo off",
    "chcp 65001 >nul",
    "title Shrimp Zone Seafood System",
    `powershell -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${encoded}`,
    "timeout /t 2 >nul",
  ].join("\r\n");

  return new NextResponse(batContent, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="Install-ShrimpZone-${target}.bat"`,
      "Cache-Control": "no-store",
    },
  });
}
