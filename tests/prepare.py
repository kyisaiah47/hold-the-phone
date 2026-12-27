"""Use local PACO-LVIS validation labels and licensed COCO files, without publishing either."""
import json
from pathlib import Path
import shutil
import sys

labels = json.loads(Path(sys.argv[1]).read_text())
images = {item['id']:item for item in labels['images']}
categories = {item['id']:item['name'] for item in labels['categories']}
root = Path(__file__).parent
out = root/'local'
out.mkdir(exist_ok=True)
rows = []
for filename in sys.argv[3:] or ['cases.json', 'large.json', 'fresh.json', 'holdout.json']:
    for key, part, phrase in json.loads((root/filename).read_text()):
        image = images[key]
        assert image['license'] in (4, 5)
        width, height = image['width'], image['height']
        boxes = []
        for ann in labels['annotations']:
            if ann['image_id'] == key and categories[ann['category_id']] == part:
                x,y,w,h = ann['bbox']
                boxes.append([x/width,y/height,w/width,h/height])
        assert boxes or part is None
        source=Path(sys.argv[2])/f"{key}.jpg"
        if source.resolve()!=out/source.name: shutil.copyfile(source,out/source.name)
        rows.append([key,phrase,boxes])
(out/'set.json').write_text(json.dumps(rows))
