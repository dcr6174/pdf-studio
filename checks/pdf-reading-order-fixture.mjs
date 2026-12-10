export function readingOrderFixture({tagged = true, reordered = true, text = true} = {}) {
  const content = text ? [
    '/P <</MCID 0>> BDC BT /F1 16 Tf 40 650 Td (Second paragraph) Tj ET EMC',
    '/Artifact BMC BT /F1 12 Tf 40 690 Td (Running header) Tj ET EMC',
    '/P <</MCID 1>> BDC BT /F1 16 Tf 40 670 Td (First paragraph) Tj ET EMC',
  ].join('\n') : 'q 0.8 g 40 640 180 60 re f Q'
  const refs = reordered ? '8 0 R 7 0 R' : '7 0 R 8 0 R'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R' + (tagged ? ' /MarkInfo << /Marked true >> /StructTreeRoot 6 0 R' : '') + ' >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R'+(tagged ? ' /StructParents 0' : '')+' >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream',
  ]
  if (tagged) objects.push(
    '<< /Type /StructTreeRoot /K ['+refs+'] /ParentTree 9 0 R /ParentTreeNextKey 1 >>',
    '<< /Type /StructElem /S /P /P 6 0 R /Pg 3 0 R /K 0 >>',
    '<< /Type /StructElem /S /P /P 6 0 R /Pg 3 0 R /K 1 >>',
    '<< /Nums [0 [7 0 R 8 0 R]] >>',
  )
  let pdf = '%PDF-1.7\n'
  const offsets = [0]
  objects.forEach((object, index) => {
    offsets.push(pdf.length)
    pdf += (index + 1)+' 0 obj\n'+object+'\nendobj\n'
  })
  const xref = pdf.length
  pdf += 'xref\n0 '+offsets.length+'\n0000000000 65535 f \n'
  for (const offset of offsets.slice(1)) pdf += String(offset).padStart(10,'0')+' 00000 n \n'
  pdf += 'trailer\n<< /Root 1 0 R /Size '+offsets.length+' >>\nstartxref\n'+xref+'\n%%EOF\n'
  return new TextEncoder().encode(pdf)
}
