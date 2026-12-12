import fitz

def verify_pdf(path, paper):
    expected=['Owls','Robins','Otters','Foxes'] if paper=='A4' else ['Ana','René','Omar','Chloe','Kenji','Nora','Luca','Mina']
    width,height=(297*72/25.4,210*72/25.4) if paper=='A4' else (792,612)
    with fitz.open(path) as pdf:
        assert len(pdf)==1
        page=pdf[0]
        assert abs(page.rect.width-width)<.0001 and abs(page.rect.height-height)<.0001
        vector=page.get_drawings()
        assert len(vector)==6*len(expected)-5, len(vector)
        assert all(len(path['items'])==1 and path['items'][0][0]=='l' for path in vector)
        lines=[line.strip() for line in page.get_text().splitlines()]
        assert all(lines.count(label)==1 for label in expected),lines
        assert lines[-len(expected):]==expected
        assert len([d for d in vector if d['rect'].width<.0001])==len(expected)-1
        assert 'Champion' in lines and not page.get_images()
