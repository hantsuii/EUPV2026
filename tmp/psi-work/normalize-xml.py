"""Make namespace-equivalent Artifact XLSX XML readable by ExcelJS 4.4."""
import pathlib, sys, zipfile, xml.etree.ElementTree as ET
target=pathlib.Path(sys.argv[1])
with zipfile.ZipFile(target) as archive:
    contents={info.filename:(info,archive.read(info.filename)) for info in archive.infolist()}
count=0
namespace=b'xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
for name,(info,data) in list(contents.items()):
    if name.endswith('.xml') and namespace in data:
        revised=data.replace(namespace,b'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"').replace(b'<x:',b'<').replace(b'</x:',b'</')
        # Assert parsed names, attributes and content are unchanged by lexical normalization.
        assert ET.tostring(ET.fromstring(data))==ET.tostring(ET.fromstring(revised)),name
        contents[name]=(info,revised);count+=1
with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED) as archive:
    for info,data in contents.values(): archive.writestr(info,data)
print('Normalized namespace spelling in',count,'XML parts; parsed document content unchanged.')
