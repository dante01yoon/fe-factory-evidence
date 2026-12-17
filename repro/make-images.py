import json
from pathlib import Path
from PIL import Image
from PIL.PngImagePlugin import PngInfo

root = Path(__file__).parent
workflow = json.loads((root / 'workflow.json').read_text())
workflow['groups'] = [{'title': 'Layout marker', 'bounding': [40, 120, 1000, 650], 'color': '#3f789e', 'font_size': 24, 'flags': {}}]
(root / 'workflow.json').write_text(json.dumps(workflow, indent=2))
prompt = {'1': {'class_type': 'EmptyImage', 'inputs': {'width': 64, 'height': 64, 'batch_size': 1, 'color': 3368703}}, '2': {'class_type': 'AUSBOSS_NODES_SaveImage', 'inputs': {'images': ['1', 0], 'filename_prefix': 'triage', 'format': 'webp lossless', 'save_metadata': True}}}
image = Image.new('RGB', (64, 64), '#3366ff')
for name, fields in {
    'object.webp': {0x010E: json.dumps({'workflow': workflow, 'prompt': prompt})},
    'ausboss-v2.27-layout.webp': {0x010E: json.dumps({'workflow': workflow}), 0x010F: 'prompt:' + json.dumps(prompt)},
    'legacy.webp': {0x010F: 'Workflow:' + json.dumps(workflow), 0x0110: 'Prompt:' + json.dumps(prompt)}
}.items():
    exif = Image.Exif()
    for tag, value in fields.items():
        exif[tag] = value
    image.save(root / name, 'WEBP', lossless=True, exif=exif.tobytes())
info = PngInfo()
info.add_text('workflow', json.dumps(workflow))
info.add_text('prompt', json.dumps(prompt))
image.save(root / 'control.png', pnginfo=info)
