namespace MAI_Losts_API.Services;

public sealed class AppPaths
{
    public string Data { get; }
    public string Uploads { get; }
    public AppPaths(IWebHostEnvironment env, IConfiguration config)
    {
        Data = Path.GetFullPath(config["DataDirectory"] ?? "../data", env.ContentRootPath);
        Uploads = Path.Combine(Data, "uploads");
        Directory.CreateDirectory(Uploads);
        if (!OperatingSystem.IsWindows()) File.SetUnixFileMode(Data, UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute);
    }
}
