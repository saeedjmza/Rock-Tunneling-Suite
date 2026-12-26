using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Diagnostics;
using System.Threading;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Reflection;
using System.IO.Compression;
using System.Drawing;
using System.Windows.Forms;
using System.Runtime.InteropServices;

namespace Tunnelapp
{
    static class Program
    {
        private const int FIXED_FALLBACK_PORT_START = 47821;
        private const int FIXED_FALLBACK_PORT_END = 47830;

        private static TcpListener _tcpListener;
        private static int _port;
        private static volatile bool _running = true;
        private static DateTime _lastActivity = DateTime.UtcNow;
        private static DateTime _startTime = DateTime.UtcNow;

        private static readonly Dictionary<string, byte[]> _memoryFiles =
            new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase);

        private static readonly Dictionary<string, byte[]> _webView2Assemblies =
            new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase);

        private static string _portableDataDir;
        internal static readonly string AppVersion = ResolveAppVersion();

        private static string ResolveAppVersion()
        {
            try
            {
                Assembly asm = Assembly.GetExecutingAssembly();
                object[] attrs = asm.GetCustomAttributes(typeof(AssemblyInformationalVersionAttribute), false);
                if (attrs != null && attrs.Length > 0)
                {
                    string infoVer = ((AssemblyInformationalVersionAttribute)attrs[0]).InformationalVersion;
                    if (!string.IsNullOrEmpty(infoVer))
                    {
                        return infoVer.Trim();
                    }
                }
                Version v = asm.GetName().Version;
                if (v != null)
                {
                    return string.Format("{0}.{1}.{2}", v.Major, v.Minor, v.Build);
                }
            }
            catch { }
            return "1.0.0";
        }

        [DllImport("user32.dll", EntryPoint = "MessageBoxW", CharSet = CharSet.Unicode)]
        private static extern int ShowNativeBox(IntPtr hWnd, string text, string caption, uint type);

        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [DllImport("user32.dll")]
        private static extern bool SetProcessDpiAwarenessContext(IntPtr dpiFlag);

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern IntPtr LoadLibraryW(string lpLibFileName);

        private static void EnableHiDpi()
        {
            try
            {
                // DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 = -4 (Windows 10 1703+ / Windows 11)
                SetProcessDpiAwarenessContext(new IntPtr(-4));
            }
            catch
            {
                try { SetProcessDPIAware(); } catch { }
            }
        }

        private static void ShowError(string message, string caption)
        {
            try { ShowNativeBox(IntPtr.Zero, message, caption, 0x10); }
            catch { Console.WriteLine(caption + ": " + message); }
        }

        private static void ShowWarning(string message, string caption)
        {
            try { ShowNativeBox(IntPtr.Zero, message, caption, 0x30); }
            catch { Console.WriteLine(caption + ": " + message); }
        }

        [STAThread]
        static void Main(string[] args)
        {
            _startTime = DateTime.UtcNow;
            _lastActivity = DateTime.UtcNow;

            EnableHiDpi();
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            _portableDataDir = ResolvePortableDataDirectory();

            // 1. Load self-contained web assets directly from embedded EXE resource
            bool loaded = LoadEmbeddedAssetBundle("TunnelappAssets", _memoryFiles, true);
            if (!loaded)
            {
                string exeDir = AppDomain.CurrentDomain.BaseDirectory;
                string webRoot = LocateWebRoot(exeDir);
                if (webRoot != null && File.Exists(Path.Combine(webRoot, "index.html")))
                {
                    LoadDiskFiles(webRoot);
                    loaded = _memoryFiles.ContainsKey("index.html");
                }
            }

            if (!loaded || !_memoryFiles.ContainsKey("index.html"))
            {
                ShowError(
                    "Application assets could not be extracted from the executable.\n\nPlease ensure the TunnelApp executable is intact and not corrupted.",
                    "TunnelApp " + AppVersion + " - Startup Error"
                );
                return;
            }

            // 2. Load embedded WebView2 assemblies & pre-load native WebView2Loader.dll before touching WebView2 types
            bool wv2Ready = PrepareEmbeddedWebView2();
            if (wv2Ready)
            {
                try
                {
                    string startupNote;
                    bool handledByWebView = WebViewDesktopRunner.Run(_memoryFiles, _portableDataDir, out startupNote);
                    if (handledByWebView)
                    {
                        return;
                    }
                }
                catch
                {
                    // Fall through to fixed-port app-window fallback
                }
            }

            // 3. Graceful fallback ONLY if Microsoft Edge WebView2 Runtime is missing on an older system:
            // Uses a fixed deterministic port (47821) + portable BrowserProfile so localStorage still persists!
            RunFixedPortAppFallback();
        }

        private static string ResolvePortableDataDirectory()
        {
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            string portableCandidate = Path.Combine(exeDir, "TunnelappData");
            if (IsDirectoryWritable(portableCandidate))
            {
                return portableCandidate;
            }

            string localAppData = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "Tunnelapp1.0",
                "TunnelappData"
            );
            try { if (!Directory.Exists(localAppData)) Directory.CreateDirectory(localAppData); } catch { }
            return localAppData;
        }

        private static bool IsDirectoryWritable(string dirPath)
        {
            try
            {
                if (!Directory.Exists(dirPath)) Directory.CreateDirectory(dirPath);
                string probe = Path.Combine(dirPath, ".write_probe_" + Process.GetCurrentProcess().Id + ".tmp");
                File.WriteAllText(probe, "ok");
                File.Delete(probe);
                return true;
            }
            catch
            {
                return false;
            }
        }

        private static bool PrepareEmbeddedWebView2()
        {
            try
            {
                bool loadedBundle = LoadEmbeddedAssetBundle("WebView2Bundle", _webView2Assemblies, false);
                if (!loadedBundle)
                {
                    return false;
                }

                AppDomain.CurrentDomain.AssemblyResolve += ResolveEmbeddedAssembly;

                string archFolder = IntPtr.Size == 8 ? "x64" : "x86";
                string loaderKey = IntPtr.Size == 8 ? "WebView2Loader_x64.dll" : "WebView2Loader_x86.dll";

                byte[] loaderBytes;
                if (_webView2Assemblies.TryGetValue(loaderKey, out loaderBytes) && loaderBytes != null && loaderBytes.Length > 0)
                {
                    string binDir = Path.Combine(_portableDataDir, "bin", archFolder);
                    if (!Directory.Exists(binDir)) Directory.CreateDirectory(binDir);

                    string loaderPath = Path.Combine(binDir, "WebView2Loader.dll");
                    bool needsWrite = !File.Exists(loaderPath);
                    if (!needsWrite)
                    {
                        try
                        {
                            FileInfo fi = new FileInfo(loaderPath);
                            if (fi.Length != loaderBytes.Length) needsWrite = true;
                        }
                        catch { needsWrite = true; }
                    }

                    if (needsWrite)
                    {
                        File.WriteAllBytes(loaderPath, loaderBytes);
                    }

                    LoadLibraryW(loaderPath);
                }

                return _webView2Assemblies.ContainsKey("Microsoft.Web.WebView2.Core.dll") &&
                       _webView2Assemblies.ContainsKey("Microsoft.Web.WebView2.WinForms.dll");
            }
            catch
            {
                return false;
            }
        }

        private static Assembly ResolveEmbeddedAssembly(object sender, ResolveEventArgs args)
        {
            try
            {
                string simpleName = new AssemblyName(args.Name).Name + ".dll";
                byte[] asmBytes;
                if (_webView2Assemblies.TryGetValue(simpleName, out asmBytes) && asmBytes != null)
                {
                    return Assembly.Load(asmBytes);
                }
            }
            catch { }
            return null;
        }

        private static bool LoadEmbeddedAssetBundle(string preferredResourceName, Dictionary<string, byte[]> targetMap, bool storeBackslashKeys)
        {
            try
            {
                Assembly assembly = Assembly.GetExecutingAssembly();
                Stream stream = assembly.GetManifestResourceStream(preferredResourceName);
                if (stream == null)
                {
                    string[] names = assembly.GetManifestResourceNames();
                    foreach (string name in names)
                    {
                        if (name.IndexOf(preferredResourceName, StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            stream = assembly.GetManifestResourceStream(name);
                            break;
                        }
                        if (preferredResourceName == "TunnelappAssets" &&
                            (name.EndsWith("app_assets.bundle", StringComparison.OrdinalIgnoreCase) ||
                             name.IndexOf("assets.bundle", StringComparison.OrdinalIgnoreCase) >= 0))
                        {
                            stream = assembly.GetManifestResourceStream(name);
                            break;
                        }
                        if (preferredResourceName == "WebView2Bundle" &&
                            name.EndsWith("webview2.bundle", StringComparison.OrdinalIgnoreCase))
                        {
                            stream = assembly.GetManifestResourceStream(name);
                            break;
                        }
                    }
                }

                if (stream == null) return false;

                using (BinaryReader reader = new BinaryReader(stream))
                {
                    byte[] magic = reader.ReadBytes(4);
                    if (magic.Length < 4 ||
                        magic[0] != (byte)'T' || magic[1] != (byte)'A' ||
                        magic[2] != (byte)'P' || magic[3] != (byte)'P')
                    {
                        return false;
                    }

                    reader.ReadInt32(); // bundle format version
                    int fileCount = reader.ReadInt32();

                    for (int i = 0; i < fileCount; i++)
                    {
                        ushort pathLen = reader.ReadUInt16();
                        byte[] pathBytes = reader.ReadBytes(pathLen);
                        string relPath = Encoding.UTF8.GetString(pathBytes);

                        uint rawSize = reader.ReadUInt32();
                        uint compSize = reader.ReadUInt32();

                        byte[] compData = reader.ReadBytes((int)compSize);
                        byte[] rawData = new byte[rawSize];

                        using (MemoryStream ms = new MemoryStream(compData))
                        using (DeflateStream ds = new DeflateStream(ms, CompressionMode.Decompress))
                        {
                            int totalRead = 0;
                            while (totalRead < rawSize)
                            {
                                int read = ds.Read(rawData, totalRead, (int)rawSize - totalRead);
                                if (read == 0) break;
                                totalRead += read;
                            }
                        }

                        string normFwd = relPath.Replace('\\', '/');
                        targetMap[normFwd] = rawData;
                        if (storeBackslashKeys)
                        {
                            targetMap[relPath.Replace('/', '\\')] = rawData;
                        }
                    }
                }

                return targetMap.Count > 0;
            }
            catch
            {
                return false;
            }
        }

        private static void LoadDiskFiles(string dir)
        {
            try
            {
                string[] files = Directory.GetFiles(dir, "*.*", SearchOption.AllDirectories);
                foreach (string f in files)
                {
                    string rel = f.Substring(dir.Length).TrimStart('\\', '/');
                    byte[] bytes = File.ReadAllBytes(f);
                    _memoryFiles[rel.Replace('\\', '/')] = bytes;
                    _memoryFiles[rel.Replace('/', '\\')] = bytes;
                }
            }
            catch { }
        }

        private static string LocateWebRoot(string startDir)
        {
            string[] possiblePaths = new string[]
            {
                Path.Combine(startDir, "dist"),
                Path.Combine(startDir, "..", "dist"),
                Path.Combine(startDir, "resources", "dist"),
                startDir
            };

            foreach (string p in possiblePaths)
            {
                if (Directory.Exists(p) && File.Exists(Path.Combine(p, "index.html")))
                {
                    return Path.GetFullPath(p);
                }
            }
            return null;
        }

        private static void RunFixedPortAppFallback()
        {
            bool started = false;
            Exception lastNetEx = null;

            for (int p = FIXED_FALLBACK_PORT_START; p <= FIXED_FALLBACK_PORT_END; p++)
            {
                try
                {
                    _tcpListener = new TcpListener(IPAddress.Loopback, p);
                    _tcpListener.Start();
                    _port = p;
                    started = true;
                    break;
                }
                catch (Exception ex)
                {
                    lastNetEx = ex;
                    _tcpListener = null;
                }
            }

            if (!started)
            {
                try
                {
                    _tcpListener = new TcpListener(IPAddress.Loopback, 0);
                    _tcpListener.Start();
                    _port = ((IPEndPoint)_tcpListener.LocalEndpoint).Port;
                    started = true;
                }
                catch (Exception ex)
                {
                    lastNetEx = ex;
                }
            }

            if (!started)
            {
                ShowError(
                    "Failed to bind local application port:\n\n" + (lastNetEx != null ? lastNetEx.Message : "Unknown error") +
                    "\n\nPlease ensure loopback networking (127.0.0.1) is permitted.",
                    "TunnelApp " + AppVersion + " - Network Error"
                );
                return;
            }

            Thread serverThread = new Thread(ListenLoop);
            serverThread.IsBackground = true;
            serverThread.Start();

            string appUrl = "http://127.0.0.1:" + _port + "/";
            LaunchFallbackAppWindow(appUrl);

            while (_running)
            {
                Thread.Sleep(1000);
                if ((DateTime.UtcNow - _startTime).TotalSeconds > 35)
                {
                    if ((DateTime.UtcNow - _lastActivity).TotalSeconds > 20)
                    {
                        break;
                    }
                }
            }

            _running = false;
            try { _tcpListener.Stop(); } catch { }
        }

        private static void ListenLoop()
        {
            while (_running)
            {
                try
                {
                    TcpClient client = _tcpListener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(HandleClient, client);
                }
                catch
                {
                    if (!_running) break;
                }
            }
        }

        private static void HandleClient(object state)
        {
            TcpClient client = (TcpClient)state;
            client.NoDelay = true;
            try
            {
                using (NetworkStream stream = client.GetStream())
                {
                    byte[] buffer = new byte[8192];
                    int bytesRead = stream.Read(buffer, 0, buffer.Length);
                    if (bytesRead <= 0) return;

                    string requestText = Encoding.ASCII.GetString(buffer, 0, bytesRead);
                    string[] lines = requestText.Split(new string[] { "\r\n" }, StringSplitOptions.None);
                    if (lines.Length == 0) return;

                    string[] parts = lines[0].Split(' ');
                    if (parts.Length < 2) return;

                    string rawUrl = parts[1];
                    _lastActivity = DateTime.UtcNow;

                    int qIdx = rawUrl.IndexOf('?');
                    if (qIdx >= 0) rawUrl = rawUrl.Substring(0, qIdx);

                    string cleanPath = Uri.UnescapeDataString(rawUrl).TrimStart('/');
                    if (string.IsNullOrEmpty(cleanPath)) cleanPath = "index.html";

                    if (cleanPath.Equals("api/ping", StringComparison.OrdinalIgnoreCase))
                    {
                        byte[] ok = Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 2\r\nConnection: close\r\n\r\nOK");
                        stream.Write(ok, 0, ok.Length);
                        return;
                    }

                    if (cleanPath.Equals("api/shutdown", StringComparison.OrdinalIgnoreCase))
                    {
                        byte[] bye = Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 2\r\nConnection: close\r\n\r\nOK");
                        stream.Write(bye, 0, bye.Length);
                        new Thread(() => { Thread.Sleep(800); _running = false; }).Start();
                        return;
                    }

                    byte[] data = ResolveAssetBytes(_memoryFiles, cleanPath);
                    if (data != null)
                    {
                        string mime = GetMimeType(cleanPath);
                        string header = string.Format(
                            "HTTP/1.1 200 OK\r\nContent-Type: {0}\r\nContent-Length: {1}\r\nCache-Control: no-store, no-cache, must-revalidate\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n",
                            mime, data.Length
                        );
                        byte[] hBytes = Encoding.ASCII.GetBytes(header);
                        stream.Write(hBytes, 0, hBytes.Length);
                        stream.Write(data, 0, data.Length);
                    }
                    else
                    {
                        byte[] notFound = Encoding.ASCII.GetBytes("HTTP/1.1 404 Not Found\r\nContent-Type: text/plain\r\nContent-Length: 9\r\nConnection: close\r\n\r\nNot Found");
                        stream.Write(notFound, 0, notFound.Length);
                    }
                }
            }
            catch { }
            finally
            {
                try { client.Close(); } catch { }
            }
        }

        private static void LaunchFallbackAppWindow(string url)
        {
            string profileDir = Path.Combine(_portableDataDir, "BrowserProfile");
            try { if (!Directory.Exists(profileDir)) Directory.CreateDirectory(profileDir); } catch { }

            string[] edgePaths = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft\\Edge\\Application\\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft\\Edge\\Application\\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Microsoft\\Edge\\Application\\msedge.exe")
            };

            foreach (string edge in edgePaths)
            {
                if (File.Exists(edge))
                {
                    try
                    {
                        ProcessStartInfo psi = new ProcessStartInfo();
                        psi.FileName = edge;
                        psi.Arguments = string.Format("--app=\"{0}\" --window-size=1280,850 --user-data-dir=\"{1}\" --no-first-run --no-default-browser-check", url, profileDir);
                        psi.UseShellExecute = false;
                        Process.Start(psi);
                        return;
                    }
                    catch { }
                }
            }

            string[] chromePaths = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Google\\Chrome\\Application\\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Google\\Chrome\\Application\\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Google\\Chrome\\Application\\chrome.exe")
            };

            foreach (string chrome in chromePaths)
            {
                if (File.Exists(chrome))
                {
                    try
                    {
                        ProcessStartInfo psi = new ProcessStartInfo();
                        psi.FileName = chrome;
                        psi.Arguments = string.Format("--app=\"{0}\" --window-size=1280,850 --user-data-dir=\"{1}\" --no-first-run --no-default-browser-check", url, profileDir);
                        psi.UseShellExecute = false;
                        Process.Start(psi);
                        return;
                    }
                    catch { }
                }
            }

            try
            {
                Process.Start(url);
            }
            catch (Exception ex)
            {
                ShowWarning(
                    "Could not launch standalone desktop window (WebView2 Runtime not detected).\n\nPlease open: " + url + "\n\nDetails: " + ex.Message,
                    "TunnelApp " + AppVersion + " - Desktop Host Notice"
                );
            }
        }

        public static byte[] ResolveAssetBytes(Dictionary<string, byte[]> files, string cleanPath)
        {
            byte[] data = null;
            if (!files.TryGetValue(cleanPath, out data))
            {
                string alt = cleanPath.Replace('/', '\\');
                if (!files.TryGetValue(alt, out data))
                {
                    if (!Path.HasExtension(cleanPath))
                    {
                        files.TryGetValue("index.html", out data);
                    }
                }
            }
            return data;
        }

        public static string GetMimeType(string path)
        {
            string ext = Path.GetExtension(path).ToLowerInvariant();
            switch (ext)
            {
                case ".html": return "text/html; charset=utf-8";
                case ".js":
                case ".mjs": return "application/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".svg": return "image/svg+xml";
                case ".png": return "image/png";
                case ".jpg":
                case ".jpeg": return "image/jpeg";
                case ".ico": return "image/x-icon";
                case ".woff": return "font/woff";
                case ".woff2": return "font/woff2";
                case ".ttf": return "font/ttf";
                case ".wasm": return "application/wasm";
                case ".webp": return "image/webp";
                default: return "application/octet-stream";
            }
        }
    }

    // Isolated class so .NET JIT only resolves Microsoft.Web.WebView2.* after AssemblyResolve + LoadLibrary are active
    internal static class WebViewDesktopRunner
    {
        private const string APP_ORIGIN = "https://tunnelapp.local";

        public static bool Run(Dictionary<string, byte[]> memoryFiles, string portableDataDir, out string errorReason)
        {
            errorReason = null;

            try
            {
                string availableVersion = Microsoft.Web.WebView2.Core.CoreWebView2Environment.GetAvailableBrowserVersionString(null);
                if (string.IsNullOrEmpty(availableVersion))
                {
                    errorReason = "WebView2 Runtime not installed.";
                    return false;
                }
            }
            catch (Exception ex)
            {
                errorReason = ex.Message;
                return false;
            }

            using (DesktopWebViewForm form = new DesktopWebViewForm(memoryFiles, portableDataDir))
            {
                Application.Run(form);
                if (form.FallbackRequested)
                {
                    errorReason = form.InitErrorMessage;
                    return false;
                }
            }

            return true;
        }

        private sealed class DesktopWebViewForm : Form
        {
            private readonly Dictionary<string, byte[]> _files;
            private readonly string _dataDir;
            private readonly string _configPath;
            private Microsoft.Web.WebView2.WinForms.WebView2 _webView;
            private Microsoft.Web.WebView2.Core.CoreWebView2Environment _env;

            public bool FallbackRequested { get; private set; }
            public string InitErrorMessage { get; private set; }

            public DesktopWebViewForm(Dictionary<string, byte[]> files, string dataDir)
            {
                _files = files;
                _dataDir = dataDir;
                _configPath = Path.Combine(_dataDir, "window.cfg");

                this.Text = "TunnelApp " + Program.AppVersion + " - Geomechanical Tunnel Design & Classification";
                this.BackColor = Color.FromArgb(2, 6, 23);
                this.MinimumSize = new Size(880, 620);
                this.StartPosition = FormStartPosition.CenterScreen;

                RestoreWindowState();
                LoadEmbeddedIcon();

                _webView = new Microsoft.Web.WebView2.WinForms.WebView2();
                _webView.Dock = DockStyle.Fill;
                _webView.DefaultBackgroundColor = Color.FromArgb(2, 6, 23);
                this.Controls.Add(_webView);

                this.Load += OnFormLoad;
                this.FormClosing += OnFormClosing;
            }

            private void LoadEmbeddedIcon()
            {
                try
                {
                    byte[] icoBytes;
                    if (_files.TryGetValue("favicon.ico", out icoBytes) && icoBytes != null && icoBytes.Length > 0)
                    {
                        using (MemoryStream ms = new MemoryStream(icoBytes))
                        {
                            this.Icon = new Icon(ms);
                        }
                    }
                    else
                    {
                        this.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
                    }
                }
                catch { }
            }

            private void RestoreWindowState()
            {
                int w = 1320;
                int h = 860;
                bool maximized = false;

                try
                {
                    if (File.Exists(_configPath))
                    {
                        string[] parts = File.ReadAllText(_configPath).Trim().Split(',');
                        if (parts.Length >= 2)
                        {
                            int pw, ph;
                            if (int.TryParse(parts[0], out pw) && pw >= 880 && pw <= 7680) w = pw;
                            if (int.TryParse(parts[1], out ph) && ph >= 620 && ph <= 4320) h = ph;
                            if (parts.Length >= 3 && parts[2] == "1") maximized = true;
                        }
                    }
                }
                catch { }

                Rectangle workArea = Screen.PrimaryScreen != null ? Screen.PrimaryScreen.WorkingArea : new Rectangle(0, 0, 1366, 768);
                if (w > workArea.Width) w = Math.Max(880, workArea.Width - 24);
                if (h > workArea.Height) h = Math.Max(620, workArea.Height - 24);

                this.Size = new Size(w, h);
                if (maximized)
                {
                    this.WindowState = FormWindowState.Maximized;
                }
            }

            private void SaveWindowState()
            {
                try
                {
                    if (!Directory.Exists(_dataDir)) Directory.CreateDirectory(_dataDir);
                    bool isMax = this.WindowState == FormWindowState.Maximized;
                    Rectangle bounds = isMax ? this.RestoreBounds : this.Bounds;
                    if (bounds.Width >= 880 && bounds.Height >= 620)
                    {
                        File.WriteAllText(_configPath, string.Format("{0},{1},{2}", bounds.Width, bounds.Height, isMax ? 1 : 0));
                    }
                }
                catch { }
            }

            private async void OnFormLoad(object sender, EventArgs e)
            {
                try
                {
                    string profileDir = Path.Combine(_dataDir, "WebView2Profile");
                    if (!Directory.Exists(profileDir)) Directory.CreateDirectory(profileDir);

                    _env = await Microsoft.Web.WebView2.Core.CoreWebView2Environment.CreateAsync(null, profileDir, null);
                    await _webView.EnsureCoreWebView2Async(_env);

                    Microsoft.Web.WebView2.Core.CoreWebView2 core = _webView.CoreWebView2;
                    core.Settings.AreDevToolsEnabled = false;
                    core.Settings.IsStatusBarEnabled = false;
                    core.Settings.IsSwipeNavigationEnabled = false;
                    core.Settings.AreBrowserAcceleratorKeysEnabled = true;
                    core.Settings.AreDefaultContextMenusEnabled = true;
                    core.Settings.AreDefaultScriptDialogsEnabled = true;
                    core.Settings.IsBuiltInErrorPageEnabled = true;

                    core.AddWebResourceRequestedFilter(APP_ORIGIN + "/*", Microsoft.Web.WebView2.Core.CoreWebView2WebResourceContext.All);
                    core.WebResourceRequested += OnWebResourceRequested;
                    core.NavigationStarting += OnNavigationStarting;
                    core.NewWindowRequested += OnNewWindowRequested;
                    core.WindowCloseRequested += (s2, e2) =>
                    {
                        try { this.Close(); } catch { }
                    };
                    core.DocumentTitleChanged += (s2, e2) =>
                    {
                        try
                        {
                            string docTitle = core.DocumentTitle;
                            if (!string.IsNullOrEmpty(docTitle))
                            {
                                this.Text = docTitle;
                            }
                        }
                        catch { }
                    };

                    _webView.Source = new Uri(APP_ORIGIN + "/index.html");
                }
                catch (Exception ex)
                {
                    InitErrorMessage = ex.Message;
                    FallbackRequested = true;
                    try { this.Close(); } catch { }
                }
            }

            private void OnWebResourceRequested(object sender, Microsoft.Web.WebView2.Core.CoreWebView2WebResourceRequestedEventArgs e)
            {
                try
                {
                    Uri uri = new Uri(e.Request.Uri);
                    if (!uri.Host.Equals("tunnelapp.local", StringComparison.OrdinalIgnoreCase))
                    {
                        return;
                    }

                    string cleanPath = Uri.UnescapeDataString(uri.AbsolutePath).TrimStart('/');
                    if (string.IsNullOrEmpty(cleanPath)) cleanPath = "index.html";

                    byte[] data = Program.ResolveAssetBytes(_files, cleanPath);
                    if (data != null)
                    {
                        string mime = Program.GetMimeType(cleanPath);
                        string headers = string.Format("Content-Type: {0}\r\nCache-Control: no-store, no-cache, must-revalidate", mime);
                        e.Response = _env.CreateWebResourceResponse(new MemoryStream(data, false), 200, "OK", headers);
                    }
                    else
                    {
                        byte[] notFoundBytes = Encoding.UTF8.GetBytes("Not Found");
                        e.Response = _env.CreateWebResourceResponse(new MemoryStream(notFoundBytes, false), 404, "Not Found", "Content-Type: text/plain");
                    }
                }
                catch { }
            }

            private void OnNavigationStarting(object sender, Microsoft.Web.WebView2.Core.CoreWebView2NavigationStartingEventArgs e)
            {
                try
                {
                    string uriStr = e.Uri ?? "";
                    if (uriStr.StartsWith(APP_ORIGIN, StringComparison.OrdinalIgnoreCase) ||
                        uriStr.StartsWith("about:", StringComparison.OrdinalIgnoreCase) ||
                        uriStr.StartsWith("data:", StringComparison.OrdinalIgnoreCase) ||
                        uriStr.StartsWith("blob:", StringComparison.OrdinalIgnoreCase))
                    {
                        return;
                    }

                    if (uriStr.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                        uriStr.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                    {
                        e.Cancel = true;
                        OpenExternalUrl(uriStr);
                    }
                }
                catch { }
            }

            private void OnNewWindowRequested(object sender, Microsoft.Web.WebView2.Core.CoreWebView2NewWindowRequestedEventArgs e)
            {
                try
                {
                    e.Handled = true;
                    string uriStr = e.Uri ?? "";
                    if (uriStr.StartsWith(APP_ORIGIN, StringComparison.OrdinalIgnoreCase))
                    {
                        _webView.CoreWebView2.Navigate(uriStr);
                    }
                    else if (uriStr.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                             uriStr.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                    {
                        OpenExternalUrl(uriStr);
                    }
                }
                catch { }
            }

            private static void OpenExternalUrl(string url)
            {
                try
                {
                    ProcessStartInfo psi = new ProcessStartInfo();
                    psi.FileName = url;
                    psi.UseShellExecute = true;
                    Process.Start(psi);
                }
                catch { }
            }

            private void OnFormClosing(object sender, FormClosingEventArgs e)
            {
                SaveWindowState();
            }
        }
    }
}
