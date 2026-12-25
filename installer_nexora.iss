; Inno Setup Script for Nexora POS — Homeopathic Edition
; Builds a proper Windows Setup Wizard (Program Files, Desktop Icon, Start Menu, Uninstaller)

#define MyAppName "Nexora Homeopathic POS"
#define MyAppVersion "3.6"
#define MyAppPublisher "Nexora POS"
#define MyAppExeName "Nexora_Hemopathic_v3.6.exe"

[Setup]
AppId={{8C3A9E2B-4F1D-4D87-A9C4-7B9E21C6F001}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\Nexora Homeopathic POS
DefaultGroupName={#MyAppName}
DisableWelcomePage=no
DisableDirPage=no
DisableProgramGroupPage=yes
SetupIconFile=assets\app-icon.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
OutputDir=dist_installer
OutputBaseFilename=Nexora_Hemopathic_v3.6_Setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
CloseApplications=force
CloseApplicationsFilter=*.exe

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "dist\Nexora_Hemopathic_v3.6\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "assets\app-icon.ico"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\app-icon.ico"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\app-icon.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Launch {#MyAppName}"; Flags: nowait postinstall skipifsilent runasoriginaluser

[Code]
procedure KillRunningNexora();
var
  ResultCode: Integer;
begin
  Exec('taskkill.exe', '/F /IM Nexora_Hemopathic*.exe /T', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
  Exec('taskkill.exe', '/F /IM NexoraPOS*.exe /T', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  KillRunningNexora();
  Result := '';
end;

function InitializeUninstall(): Boolean;
begin
  KillRunningNexora();
  Result := True;
end;
