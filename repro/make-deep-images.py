import json
from pathlib import Path
from PIL import Image

root = Path(__file__).parent
workflow = json.loads((root / 'workflow.json').read_text())
workflow_text = json.dumps(workflow)
prompt_text = '{"1":{"class_type":"EmptyImage","inputs":{}}}'
nested = '{"x":' * 100000 + '0' + '}' * 100000
for field, sibling, sibling_text, explicit_key, explicit_text in [
    ('workflow', 'prompt', prompt_text, 'Workflow', workflow_text),
    ('prompt', 'workflow', workflow_text, 'Prompt', prompt_text),
]:
    exif = Image.Exif()
    exif[0x010e] = '{"' + field + '":' + nested + ',"' + sibling + '":' + sibling_text + '}'
    exif[0x010f] = explicit_key + ':' + explicit_text
    Image.new('RGB', (64, 64), '#3366ff').save(root / f'deep-{field}.webp', 'WEBP', lossless=True, exif=exif.tobytes())
