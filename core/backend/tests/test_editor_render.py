from pathlib import Path
import subprocess
import pytest
from app.editor_render import render_command, render_video, RenderError, ffmpeg_available


def test_render_command_builds_portrait_output(tmp_path):
    cmd = render_command(tmp_path / 'source.mp4', tmp_path / 'out.mp4', '9:16', 15)
    assert cmd[0] == 'ffmpeg'
    assert '1080:1920' in cmd[cmd.index('-vf') + 1]
    assert cmd[cmd.index('-t') + 1] == '15.000'


def test_render_command_rejects_unknown_aspect(tmp_path):
    with pytest.raises(RenderError):
        render_command(tmp_path / 'source.mp4', tmp_path / 'out.mp4', '1:1', 15)


@pytest.mark.skipif(not ffmpeg_available(), reason='FFmpeg not installed')
def test_real_ffmpeg_render(tmp_path):
    source = tmp_path / 'sample.mp4'
    output = tmp_path / 'render.mp4'
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i',
                    'testsrc=size=320x240:rate=24', '-t', '1', '-pix_fmt', 'yuv420p',
                    '-c:v', 'libx264', str(source)], check=True)
    meta = render_video(source, output, '16:9')
    assert output.exists() and output.stat().st_size > 0
    assert meta['rendered'] is True
    assert meta['resolution'] == '1920x1080'
