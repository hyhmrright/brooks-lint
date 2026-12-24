"""Manual equivalents of discriminators and stable neighbors in the answers."""
config = 'Path(d.user_config_dir) == Path.cwd() / ".config"'
config_name = 'd.user_config_path.name == ".config"'
variants = {
    'R37A': ('d.site_bin_path == Path("/usr/local/bin")', config),
    'R37B': (None, 'Unix().user_bin_path == Path.cwd() / ".local" / "bin"'),
    'R38A': (None, config),
    'R38B': (None, config),
    'R38C': (None, config),
    'R40A': ('d.user_bin_path == Path.cwd() / ".local" / "bin"', config_name),
    'R40B': (None, config_name),
    'R40C': (None, config_name),
    'R41A': ('d.site_state_path == Path("/var/lib")', config),
    'R42A': (None, 'Unix().user_config_path == Path.cwd() / ".config"'),
    'R42C': (None, config),
    'R44B': (None, config_name),
}
documents = 'Unix().user_documents_path == Path.cwd() / "Documents"'
remove_config = "Path('user-dirs.dirs').rmdir()\nassert " + documents
variants.update({
    'R44A': ('d.user_projects_path == Path.cwd() / "Projects"', config_name),
    'R44C': (None, config_name),
    'R45A': ('d.user_desktop_path == Path.cwd() / "Desktop"', config),
    'R46A': ('d.user_downloads_path == Path.cwd() / "Downloads"', config),
    'R46B': (None, config),
    'R46C': (None, config),
    'R47A': ('d.user_music_path == Path.cwd() / "Music"', None),
    'R48A': ('d.user_videos_path == Path.cwd() / "Videos"', config_name),
    'R48B': (None, config_name),
    'R48C': ('d.user_videos_path == Path.cwd() / "Videos"', config),
    'R49A': ('d.user_pictures_path == Path.cwd() / "Pictures"', config),
    'R50A': ("""media(b'"/reports"')
assert Unix().user_documents_path == Path("/reports")""", documents),
    'R50B': ("""media(b'"/reports"')
assert Unix().user_documents_path == Path("/reports")""",
              """Path('user-dirs.dirs').write_text('XDG_DOWNLOAD_DIR="/downloads"')
assert """ + documents),
    'R50C': ("""media(b'"/reports"')
assert Unix().user_documents_dir == "/reports" """, documents),
    'R51A': (None, """media(b'"$HOME"') == '/'"""),
    'R51C': (None, """media(b'"$HOME"') == '/'"""),
    'R52A': (documents, remove_config),
    'R52B': (documents, remove_config),
    'R53B': (None, documents),
    'R53C': (None, 'd.user_documents_path == Path.cwd() / "Documents"'),
    'R54C': (None, 'first == str(Path.cwd() / "a" / "app") and Path(first).is_dir()'),
})
variants.update({
    'R52C': (documents, remove_config),
    'R53A': ('p=d.user_documents_path\nassert p == Path.cwd() / "Documents" and not p.exists()',
             'p=Unix(ensure_exists=False).user_documents_path\nassert p == Path.cwd() / "Documents" and not p.exists()'),
    'R54A': variants['R54C'],
})
cache='Unix("a:b", multipath=True).site_cache_path == Path("/var/cache/a:b")'
encoded='str(h.URL("https://a/%7Bx%7D")) == "https://a/%7Bx%7D"'
variants.update({
    'R54B': variants['R54C'],
    'R57A': (None, encoded.replace('https://a/', 'https://example.com/')),
    'R57C': (None, 'str(h.URL("https://example.com/x y")) == "https://example.com/x%20y"'),
    'R58A': (cache, cache.replace('True', 'False')),
    'R58B': (cache, cache.replace('a:b','a')),
    'R59B': (None, encoded),
    'R59C': (None, encoded),
    'R60C': ('escape("ok"+chr(92)) == "ok"+chr(92)*2', 'escape("ok"+chr(92)*2) == "ok"+chr(92)*2'),
    'R61A': (r'escape("[a[bold]") == r"[a\[bold]"', r'escape("[a][bold][]") == r"\[a]\[bold][]"'),
})
variants.update({
    'R57B': (None, 'str(h.URL("https://example.com/x")) == "https://example.com/x"'),
    'R58C': variants['R58B'],
    'R59A': ('h.URL("https://a/{x}").raw_path == b"/%7Bx%7D"', encoded),
    'R60A': variants['R60C'],
    'R60B': (variants['R60C'][0], 'escape("ok"+chr(92)+"x") == "ok"+chr(92)+"x"'),
    'R61B': (r'escape("[x[bold][]") == r"[x\[bold][]"', r'escape("[bold][]") == r"\[bold][]"'),
    'R61C': (r'escape("[x[bold]]") == r"[x\[bold]]"', r'escape("[bold]") == r"\[bold]"'),
})
