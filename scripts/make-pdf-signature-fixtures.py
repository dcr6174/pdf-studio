import hashlib, subprocess, os, sys

PLACEHOLDER_HEX = 16384  # 8192 bytes of CMS room

def build_pdf(path, text="Verify Signed PDF test page"):
    objs = []
    objs.append("<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [6 0 R] /SigFlags 3 >> >>")
    objs.append("<< /Type /Pages /Kids [3 0 R] /Count 1 >>")
    objs.append("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R /Annots [7 0 R] >>")
    objs.append("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    stream = f"BT /F1 18 Tf 72 760 Td ({text}) Tj ET"
    objs.append(f"<< /Length {len(stream)} >>\nstream\n{stream}\nendstream")
    # signature dictionary, fixed-width placeholders
    objs.append("<< /Type /Sig /Filter /Adobe.PPKLite /SubFilter /adbe.pkcs7.detached "
                "/ByteRange [0000000000 0000000000 0000000000 0000000000] "
                f"/Contents <{'0'*PLACEHOLDER_HEX}> /M (D:20261218130000+05'30') >>")
    objs.append("<< /Type /Annot /Subtype /Widget /FT /Sig /Rect [72 600 300 650] /T (Signature1) /F 132 /P 3 0 R /V 6 0 R >>")

    out = bytearray(b"%PDF-1.6\n%\xe2\xe3\xcf\xd3\n")
    offsets = []
    for i, body in enumerate(objs, start=1):
        offsets.append(len(out))
        out += f"{i} 0 obj\n{body}\nendobj\n".encode("latin-1")
    xref = len(out)
    out += f"xref\n0 {len(objs)+1}\n".encode()
    out += b"0000000000 65535 f \n"
    for off in offsets:
        out += f"{off:010d} 00000 n \n".encode()
    out += f"trailer\n<< /Size {len(objs)+1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    open(path, "wb").write(out)
    return bytes(out)

def sign(inp, outpath):
    data = bytearray(open(inp, "rb").read())
    marker = b"/Contents <"
    ci = data.index(marker) + len(marker) - 1      # position of '<'
    close = data.index(b">", ci)
    contents_start = ci
    contents_end = close + 1
    # ByteRange first: it sits inside the covered bytes, so it must be final before signing.
    br = [0, contents_start, contents_end, len(data) - contents_end]
    s = f"[{br[0]:010d} {br[1]:010d} {br[2]:010d} {br[3]:010d}]"
    bri = data.index(b"/ByteRange [")
    start = bri + len(b"/ByteRange ")
    old = data[start:start+len("[0000000000 0000000000 0000000000 0000000000]")]
    assert len(s) == len(old), (len(s), len(old))
    data[start:start+len(old)] = s.encode()
    payload = bytes(data[:contents_start]) + bytes(data[contents_end:])
    open("tosign.bin", "wb").write(payload)
    subprocess.run(["openssl","cms","-sign","-binary","-in","tosign.bin","-signer","cert.pem","-inkey","key.pem",
                    "-outform","DER","-md","sha256","-nosmimecap","-out","sig.der"], check=True)
    cms = open("sig.der","rb").read()
    hexs = cms.hex().encode()
    assert len(hexs) <= PLACEHOLDER_HEX, f"CMS too big: {len(hexs)}"
    hexs = hexs + b"0"*(PLACEHOLDER_HEX - len(hexs))
    data[ci+1:close] = hexs
    open(outpath, "wb").write(bytes(data))
    final = bytes(data)
    assert final[:contents_start] + final[contents_end:] == payload
    open(outpath + ".payload", "wb").write(payload)
    open(outpath + ".cms", "wb").write(cms)
    return br, len(data)

def variant(subfilter, out):
    src = open(__file__).read()
    patched = src.replace('/SubFilter /adbe.pkcs7.detached', '/SubFilter /' + subfilter)
    open('variant.py', 'w').write(patched)
    subprocess.run([sys.executable, 'variant.py'], check=True)
    os.replace('signed.pdf', out)

if __name__ == "__main__":
    build_pdf("unsigned.pdf")
    br, n = sign("unsigned.pdf", "signed.pdf")
    print("signed.pdf", n, "bytes, ByteRange", br, "cms", os.path.getsize("sig.der"), "bytes")
    # Variants the check needs: bytes changed after signing, bytes appended, and a
    # signature format this checker refuses to read.
    data = open("signed.pdf", "rb").read()
    at = data.index(b"Verify Signed PDF test page")
    open("tampered.pdf", "wb").write(data[:at] + b"X" + data[at + 1:])
    open("appended.pdf", "wb").write(data + b"\n% extra bytes added after signing\n")
    variant("ETSI.RFC3161", "unsupported-format.pdf")
    print("fixtures written: signed, tampered, appended, unsigned, unsupported-format")
