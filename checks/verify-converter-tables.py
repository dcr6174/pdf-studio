"""Test the visible converter with 16 source tables, checking every saved file in Python."""
import csv
import io
import json
import os
import tempfile
import subprocess
import sys
import zipfile
from xml.etree import ElementTree
from pathlib import Path

import openpyxl
import yaml
from python_calamine import CalamineWorkbook
from dbfread import DBF
from playwright.sync_api import sync_playwright, expect

base = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173").rstrip("/")
targets = "csv xlsx json tsv ods xlsb jsonl xml yaml fods dbf dif sylk".split()
data = [["code", "name", "tag"], ["007", "Fern", "green"], ["009", "Rose", "red"]]
records = [dict(zip(data[0], values)) for values in data[1:]]


def check(target, content):
    stream = io.BytesIO(content)
    if target in ("csv", "tsv"):
        assert list(csv.reader(io.StringIO(content.decode("utf-8-sig")), delimiter="\t" if target == "tsv" else ",")) == data
    elif target == "json":
        assert json.loads(content) == records
    elif target == "jsonl":
        assert [json.loads(line) for line in content.splitlines()] == records
    elif target == "yaml":
        assert yaml.safe_load(content) == records
    elif target == "xml":
        assert [{e.attrib["name"]: e.text for e in row} for row in ElementTree.fromstring(content)] == records
    elif target == "xlsx":
        book = openpyxl.load_workbook(stream, read_only=True)
        assert [list(row) for row in book.active.values] == data
        book.close()
    elif target == "xlsb":
        with CalamineWorkbook.from_filelike(stream) as book:
            assert book.get_sheet_by_index(0).to_python() == data
    elif target in ("ods", "fods"):
        if target == "ods":
            with zipfile.ZipFile(stream) as book:
                content = book.read("content.xml")
        root = ElementTree.fromstring(content)
        rows = [["".join(c.itertext()).strip() for c in row.findall("./{*}table-cell")] for row in root.findall(".//{*}table-row")]
        assert rows == data, rows[:4]
    elif target == "dbf":
        with tempfile.TemporaryDirectory() as folder:
            file = Path(folder) / 'data.dbf'
            file.write_bytes(content)
            assert list(DBF(str(file))) == records
    elif target == "dif":
        lines = content.decode("ascii").splitlines()
        assert lines[:2] == ["TABLE", "0,1"] and lines[-1] == "EOD"
        assert [lines[i+1].strip('"') for i, v in enumerate(lines) if v == "1,0"] == sum(data, [])
    elif target == "sylk":
        lines = content.decode("ascii").splitlines()
        assert lines[0].startswith("ID;") and lines[-1] == "E"
        assert [v.split(';K"')[1][:-1] for v in lines if v.startswith("C;")] == sum(data, [])
    else:
        raise ValueError(target)


def run(browser):
    page = browser.new_page(viewport={"width": 390, "height": 845}, reduced_motion="reduce")
    errors, requests = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r))
    page.goto(base + "/convert", wait_until="domcontentloaded", timeout=120000)
    page.wait_for_selector("html[data-ready]", timeout=90000)
    page.set_default_timeout(35000)
    ui = page.locator(".uc")

    def add(src, raw):
        ext = "slk" if src == "sylk" else src
        ui.locator("input[type=file]").set_input_files({
            "name": "private-rows." + ext, "mimeType": "application/octet-stream", "buffer": raw})
        ui.locator(".uc-row").first.wait_for()
        assert not ui.locator(".uc-error").count(), ui.locator(".uc-row").inner_text()

    def clear():
        ui.get_by_label("Clear all", exact=True).click()

    def select(dst):
        ui.locator(".uc-summary .uc-select").first.click()
        ui.locator('[data-format="' + dst + '"]').click()

    def submit():
        ui.locator(".uc-actions .uc-primary").click()
        ui.locator(".uc-error,.uc-done").first.wait_for()

    def save():
        submit()
        assert not ui.locator(".uc-error").count(), ui.locator(".uc-row").inner_text()
        with page.expect_download() as event:
            ui.locator(".uc-download").first.click()
        assert "pdf-studio" in event.value.suggested_filename
        return event.value.path().read_bytes()

    sources = {"csv": b"code,name,tag\n007,Fern,green\n009,Rose,red",
               "md": b"|code|name|tag|\n|---|---|---|\n|007|Fern|green|\n|009|Rose|red|",
               "html": ("<table>" + "".join("<tr><td>" + "</td><td>".join(row) + "</td></tr>" for row in data) + "</table>").encode()}
    sources["xls"] = subprocess.check_output(["node", "-e", """
        const XLSX = require('xlsx'), workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(JSON.parse(process.argv[1])), 'Data');
        process.stdout.write(XLSX.write(workbook, {bookType:'xls',type:'buffer'}));
    """, json.dumps(data)], cwd=Path(__file__).resolve().parents[1])
    verified = 0
    for src in targets + ["md", "html", "xls"]:
        add(src, sources[src])
        for dst in targets:
            if dst == src:
                continue
            select(dst)
            output = save()
            check(dst, output)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if src == "csv":
                sources[dst] = output
            verified += 1
        clear()
        print(src, verified, "downloads verified", flush=True)
    assert verified == 195 and not errors
    add("csv", "code,name\n007,తెలుగు\n008,café\n".encode())
    select("dbf")
    submit()
    expect(ui.locator(".uc-error")).to_contain_text("ASCII")
    select("json")
    ui.get_by_label("JSON layout").select_option("compact")
    out = save()
    assert b"\n" not in out and json.loads(out)[0]["name"] == "తెలుగు"
    clear()
    add("jsonl", b'{"name":"=1+1","id":"001"}\n{"name":"","id":""}')
    select("tsv")
    ui.get_by_label("Skip empty rows").check()
    assert list(csv.reader(io.StringIO(save().decode("utf-8-sig")), delimiter="\t")) == [["name", "id"], ["'=1+1", "001"]]
    clear()
    for src, raw in [("xml", b'<!DOCTYPE test><root/>'), ("yaml", b'- name: [nested]'), ("jsonl", b'{"id":9007199254740993}')]:
        add(src, raw)
        select("csv")
        submit()
        expect(ui.locator(".uc-error")).to_have_count(1)
        clear()
    assert not errors, errors
    for req in requests:
        if not req.url.startswith(("blob:", "data:")):
            packet = req.url.encode() + (req.post_data_buffer or b"")
            assert b"private-rows" not in packet and "తెలుగు".encode() not in packet
    print("Unicode, formula safety, compact exports, empty rows, invalid files and privacy checks passed")
    page.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"])
    run(browser)
    browser.close()
