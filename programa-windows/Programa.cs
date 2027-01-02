// =====================================================================
//  Spotify a Estudio Musical: queda junto al reloj de Windows y manda a la
//  app la canción que suena en el programa de Spotify (Ctrl + Alt + M o clic
//  en el ícono). Lee sólo título y artista, de lo que Windows ya muestra en
//  sus controles multimedia. No usa claves, no guarda canciones y lo único
//  que abre es la app, en el navegador.
// =====================================================================
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;
using Windows.Foundation;
using Windows.Media.Control;

class Cancion { public string Titulo = "", Artista = ""; }

static class Lector
{
    // Primero los controles multimedia (también sirven en pausa); si no contestan, el título de la ventana: "Artista - Canción"
    public static Cancion Leer()
    {
        Cancion c = null;
        try { c = DeControles(); } catch (Exception) { }
        return c ?? DeVentana();
    }

    static T Esperar<T>(IAsyncOperation<T> op)
    {
        for (int i = 0; op.Status == AsyncStatus.Started && i < 150; i++) Thread.Sleep(20);
        if (op.Status != AsyncStatus.Completed) throw new TimeoutException();
        return op.GetResults();
    }

    [MethodImpl(MethodImplOptions.NoInlining)] // en un Windows viejo, sin estos controles, falla sólo este método
    static Cancion DeControles()
    {
        foreach (var s in Esperar(GlobalSystemMediaTransportControlsSessionManager.RequestAsync()).GetSessions())
        {
            if (s.SourceAppUserModelId.IndexOf("spotify", StringComparison.OrdinalIgnoreCase) < 0) continue;
            var m = Esperar(s.TryGetMediaPropertiesAsync());
            if (!string.IsNullOrWhiteSpace(m.Title)) return new Cancion { Titulo = m.Title.Trim(), Artista = (m.Artist ?? "").Trim() };
        }
        return null;
    }

    static Cancion DeVentana()
    {
        foreach (var p in Process.GetProcessesByName("Spotify"))
            using (p)
            {
                string t; try { t = p.MainWindowTitle; } catch (Exception) { continue; }
                int i = t.IndexOf(" - ", StringComparison.Ordinal); // en pausa dice "Spotify Premium"
                if (i > 0) return new Cancion { Artista = t.Substring(0, i).Trim(), Titulo = t.Substring(i + 3).Trim() };
            }
        return null;
    }
}

class Programa : ApplicationContext
{
    const string APP = "https://pieromusica.github.io/estudio-musical/", NOMBRE = "Spotify a Estudio Musical", CLAVE = @"Software\EstudioMusicalSpotify", INICIO = @"Software\Microsoft\Windows\CurrentVersion\Run", VALOR = "EstudioMusicalSpotify";
    readonly NotifyIcon icono; readonly Teclas teclas; readonly Control hilo = new Control(); int ocupado;

    Programa(EventWaitHandle pedido, bool callado)
    {
        hilo.CreateControl(); var h = hilo.Handle;
        teclas = new Teclas(Enviar);
        var menu = new ContextMenuStrip();
        menu.Items.Add(new ToolStripMenuItem("Enviar lo que suena", null, (o, e) => Enviar()) { ShortcutKeyDisplayString = teclas.Texto, Font = new Font(menu.Font, FontStyle.Bold) });
        var abrir = new ToolStripMenuItem("Abrir la app en");
        foreach (var n in new[] { "Edge", "Chrome", "El navegador de siempre" }) { var nombre = n; abrir.DropDownItems.Add(new ToolStripMenuItem(n, null, (o, e) => Navegador = nombre)); }
        abrir.DropDownOpening += (o, e) => { foreach (ToolStripMenuItem x in abrir.DropDownItems) x.Checked = x.Text == Navegador; };
        menu.Items.Add(abrir);
        var inicio = new ToolStripMenuItem("Arrancar con Windows", null, (o, e) => ArrancaSolo = !ArrancaSolo); menu.Items.Add(inicio);
        menu.Opening += (o, e) => inicio.Checked = ArrancaSolo;
        menu.Items.Add(new ToolStripSeparator()); menu.Items.Add("Salir", null, (o, e) => ExitThread());
        icono = new NotifyIcon { Icon = new Icon(typeof(Programa).Assembly.GetManifestResourceStream("icono.ico"), SystemInformation.SmallIconSize), Text = "Mandar a Estudio Musical" + (teclas.Texto == "" ? "" : " (" + teclas.Texto + ")"), ContextMenuStrip = menu, Visible = true };
        icono.MouseClick += (o, e) => { if (e.Button == MouseButtons.Left) Enviar(); };
        // Abrirlo de nuevo (desde el menú Inicio, por ejemplo) equivale a apretar las teclas
        ThreadPool.RegisterWaitForSingleObject(pedido, (o, v) => { try { hilo.BeginInvoke((Action)Enviar); } catch (InvalidOperationException) { } }, null, -1, false);
        if (!callado) Avisar("Listo. Poné una canción en Spotify y " + (teclas.Texto == "" ? "hacé clic en este ícono." : "apretá " + teclas.Texto + "."));
    }

    void Avisar(string t) { icono.ShowBalloonTip(5000, NOMBRE, t, ToolTipIcon.None); }

    void Enviar()
    {
        if (Interlocked.Exchange(ref ocupado, 1) == 1) return;
        ThreadPool.QueueUserWorkItem(_ =>
        {
            string aviso = null;
            try
            {
                var c = Lector.Leer();
                if (c == null) aviso = "No encuentro ninguna canción. Poné una en el programa de Spotify y probá de nuevo.";
                else Abrir(APP + "?titulo=" + Uri.EscapeDataString(Corto(c.Titulo)) + "&artista=" + Uri.EscapeDataString(Corto(c.Artista)));
            }
            catch (Exception) { aviso = "No pude abrir la app. Elegí otro navegador con el botón derecho, en «Abrir la app en»."; }
            Interlocked.Exchange(ref ocupado, 0);
            if (aviso != null) try { hilo.BeginInvoke((Action)(() => Avisar(aviso))); } catch (InvalidOperationException) { }
        });
    }
    static string Corto(string t) { if (t.Length <= 250) return t; return t.Substring(0, char.IsHighSurrogate(t[249]) ? 249 : 250); }

    static void Abrir(string url)
    {
        string exe = Navegador == "Edge" ? "msedge.exe" : Navegador == "Chrome" ? "chrome.exe" : null, ruta = null;
        if (exe != null) foreach (var raiz in new[] { Registry.CurrentUser, Registry.LocalMachine })
            using (var k = raiz.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\App Paths\" + exe)) { var r = (k?.GetValue("") as string)?.Trim('"'); if (ruta == null && r != null && File.Exists(r)) ruta = r; }
        // la dirección ya va codificada: no puede traer comillas ni espacios
        Process.Start(ruta != null ? new ProcessStartInfo(ruta, "\"" + url + "\"") { UseShellExecute = false } : new ProcessStartInfo(url) { UseShellExecute = true });
    }

    static string Navegador
    {
        get { using (var k = Registry.CurrentUser.OpenSubKey(CLAVE)) return k?.GetValue("Navegador") as string ?? "Edge"; } // ahí está la extensión que trae los cifrados
        set { using (var k = Registry.CurrentUser.CreateSubKey(CLAVE)) k.SetValue("Navegador", value); }
    }
    static bool ArrancaSolo
    {
        get { using (var k = Registry.CurrentUser.OpenSubKey(INICIO)) return k?.GetValue(VALOR) != null; }
        set { using (var k = Registry.CurrentUser.CreateSubKey(INICIO)) if (value) k.SetValue(VALOR, "\"" + Application.ExecutablePath + "\" /inicio"); else k.DeleteValue(VALOR, false); }
    }

    protected override void Dispose(bool d) { if (d) { icono.Visible = false; icono.Dispose(); teclas.DestroyHandle(); hilo.Dispose(); } base.Dispose(d); }

    [STAThread]
    static void Main(string[] args)
    {
        bool nuevo;
        using (var pedido = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\EstudioMusicalSpotify", out nuevo))
        {
            if (!nuevo) { pedido.Set(); return; }
            Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
            using (var p = new Programa(pedido, Array.IndexOf(args, "/inicio") >= 0)) Application.Run(p);
        }
    }
}

// La combinación de teclas, desde cualquier programa. Si otra aplicación ya usa Ctrl + Alt + M, prueba con Mayús
class Teclas : NativeWindow
{
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h, int id, uint mod, uint tecla);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h, int id);
    const uint ALT = 1, CTRL = 2, MAYUS = 4, SIN_REPETIR = 0x4000; readonly Action alApretar; public readonly string Texto = "";
    public Teclas(Action f)
    {
        alApretar = f; CreateHandle(new CreateParams());
        if (RegisterHotKey(Handle, 1, CTRL | ALT | SIN_REPETIR, 'M')) Texto = "Ctrl + Alt + M";
        else if (RegisterHotKey(Handle, 1, CTRL | ALT | MAYUS | SIN_REPETIR, 'M')) Texto = "Ctrl + Alt + Mayús + M";
    }
    protected override void WndProc(ref Message m) { if (m.Msg == 0x0312) alApretar(); base.WndProc(ref m); }
    public override void DestroyHandle() { UnregisterHotKey(Handle, 1); base.DestroyHandle(); }
}
