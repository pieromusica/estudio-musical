using System;
using System.Windows.Forms;
using Windows.Media;
using Windows.Media.Playback;

static class SpotifyDeMentira
{
    static MediaPlayer mp;
    // Spotify.exe "título de la ventana" ["título" "artista"]   (con los dos últimos, usa los controles multimedia)
    [STAThread]
    static void Main(string[] a)
    {
        if (a.Length > 2)
        {
            mp = new MediaPlayer(); mp.CommandManager.IsEnabled = false; var s = mp.SystemMediaTransportControls;
            s.IsEnabled = true; s.IsPlayEnabled = true; s.IsPauseEnabled = true; s.DisplayUpdater.Type = MediaPlaybackType.Music;
            s.DisplayUpdater.MusicProperties.Title = a[1]; s.DisplayUpdater.MusicProperties.Artist = a[2]; s.DisplayUpdater.Update(); s.PlaybackStatus = MediaPlaybackStatus.Paused;
        }
        Application.Run(new Form { Text = a[0] });
    }
}
