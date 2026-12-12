from pathlib import Path
import fitz
import sys


def verify(name, filename):
    with fitz.open(filename) as doc:
        assert len(doc) == 1
        page = doc[0]
        is_a = '-a' in name
        w, h = (210 * 72 / 25.4, 297 * 72 / 25.4) if is_a else (612, 792)
        assert abs(page.rect.width-w) < .01 and abs(page.rect.height-h) < .01
        assert not page.get_images() and not page.get_links() and not doc.embfile_count()
        for x0,y0,x1,y1,*_ in page.get_text('words'):
            assert 12 < x0 < x1 < w-12 and 10 < y0 < y1 < h-10
        drawings = page.get_drawings()
        for shape in drawings:
            r=shape['rect']
            assert 20 < r.x0 <= r.x1 < w-20 and 20 < r.y0 <= r.y1 < h-20
        t=page.get_text()
        if name.startswith('fraction'):
            labels=['1/2','2/4','4/8'] if is_a else ['0/6','5/6','6/6']
            assert all(s in t for s in labels)
            fills=[d for d in drawings if d['fill'] is not None]
            if name.endswith('student'):
                assert not fills and 'practice worksheet' in t
            else:
                assert 'model key' in t
                expected=[.5,.5,.5] if is_a else [5/6,1]
                assert len(fills)==len(expected)
                for f,k in zip(fills,expected):
                    assert abs(f['rect'].width-(w-140)*k)<.02 and abs(f['rect'].height-26)<.02
        elif name.startswith('match'):
            choices=['Moving air','Floating droplets','Water drops'] if is_a else ['Compares distances','Locates squares','Explains symbols','Shows directions']
            terms=['Rain','Wind','Cloud'] if is_a else ['Compass','Scale','Legend','Grid']
            key=['C','A','B'] if is_a else ['D','A','C','B']
            words=page.get_text('words')
            left=[v[4] for v in words if 54<v[0]<56 and v[1]>110]
            assert left==terms
            assert [t.index(v) for v in choices]==sorted(t.index(v) for v in choices)
            answers=[v[4] for v in words if w/2-43<v[0]<w/2-41 and v[1]>110]
            blanks=[d for d in drawings if 32<d['rect'].width<34]
            if name.endswith('student'):
                assert answers==[] and len(blanks)==len(terms) and 'matching worksheet' in t
            else:
                assert answers==key and not blanks and 'matching answer key' in t
        else:
            assert 'Coordinate graph paper' in t
            assert all(x in t for x in ['\n0\n','\nx\n','\ny\n','5 mm' if is_a else '10 mm'])
            step=(5 if is_a else 10)*72/25.4
            x=[d['rect'].x0 for d in drawings if d['rect'].width<.001]
            y=[d['rect'].y0 for d in drawings if d['rect'].height<.001]
            assert len(x)==(35 if is_a else 19) and len(y)==(53 if is_a else 25)
            for seq,center in [(sorted(x),w/2),(sorted(y),h/2)]:
                assert abs(seq[len(seq)//2]-center)<.02
                assert all(abs(b-a-step)<.02 for a,b in zip(seq,seq[1:]))
            assert len([d for d in drawings if abs(d['width']-1)<.02])==2


if __name__=='__main__':
    for path in sorted(Path(sys.argv[1]).glob('*.pdf')):
        verify(path.stem, path)
        print('PASS native PDF',path.stem)
