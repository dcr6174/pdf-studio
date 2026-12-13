"""Prove both worked examples with real PDFs from the canonical tool page."""
import os
import subprocess
import sys
from playwright.sync_api import expect, sync_playwright

base=sys.argv[1].rstrip("/")
tool=base+"/business/expense-report"
samples=(
    ("reconcile-a-trip-with-company-paid-costs","Separate personal and company-paid costs after a work trip"),
    ("record-a-reimbursed-and-an-unsettled-workshop-cost","Log a workshop expense that was already reimbursed"),
)

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (1366,360):
        page=browser.new_page(viewport={"width":width,"height":800},is_mobile=width==360,has_touch=width==360,accept_downloads=True)
        writes=[]
        def allow(route):
            request=route.request
            if request.url.startswith(base+"/") or request.url.startswith(("blob:","data:")):
                if request.method not in ("GET","HEAD","OPTIONS"):
                    writes.append((request.url,request.post_data or ""))
                route.continue_()
            else:
                route.abort()
        page.route("**/*",allow)
        page.goto(base+"/business",wait_until="networkidle")
        expect(page.get_by_role("link",name="Expense Report Maker",exact=False)).to_have_attribute("href","/business/expense-report")
        assert page.goto(tool,wait_until="networkidle").ok
        expect(page.get_by_role("heading",name="Expense Report Maker")).to_be_visible()
        preview=page.locator(".biz-record-paper pre")
        submit=page.get_by_role("button",name="Download PDF")
        page.wait_for_load_state("networkidle")
        expect(submit).to_be_disabled()
        expect(page.locator(".biz-record-status")).to_contain_text("report reference")
        page.get_by_role("button",name="Try sample").click()
        expect(preview).to_contain_text("Total recorded: INR 3,200.50")
        row=page.get_by_role("group",name="Expense 1",exact=True)
        row.get_by_label("Amount").fill("1.005")
        expect(submit).to_be_disabled()
        expect(page.locator(".biz-record-status")).to_contain_text("two decimal")
        expect(preview).to_have_count(0)
        row.get_by_label("Amount").fill("640.75")
        with page.expect_download() as download:
            submit.click()
        assert download.value.suggested_filename=="pdf-studio-expense-report.pdf"
        words=subprocess.check_output(["pdftotext",download.value.path(),"-"],text=True)
        for expected in ("Railway fare","Hotel room","Local taxi","Awaiting reimbursement: INR 800.00","Company paid: INR 2,400.50","Total recorded: INR 3,200.50"):
            assert expected in words,(expected,words)
        page.get_by_role("button",name="Clear",exact=True).click()
        expect(preview).to_have_count(0)
        page.get_by_label("Report reference").fill("WORKSHOP-02")
        page.get_by_label("Prepared by").fill("Rina (example)")
        page.get_by_label("Report date",exact=True).fill("2026-05-08")
        page.get_by_label("Currency").select_option("USD")
        for index,date,label,amount,status in (
            (1,"2026-05-06","Printing supplies","28.30","reimbursed"),
            (2,"2026-05-07","Venue supplies","19.70","awaiting"),
        ):
            if index>1: page.get_by_role("button",name="Add expense").click()
            group=page.get_by_role("group",name="Expense "+str(index),exact=True)
            group.get_by_label("Expense date").fill(date)
            group.get_by_label("Description").fill(label)
            group.get_by_label("Category").fill("Materials")
            group.get_by_label("Amount").fill(amount)
            group.get_by_label("Payment status").select_option(status)
        expect(preview).to_contain_text("Total recorded: USD 48.00")
        page.get_by_role("button",name="Add expense").click()
        expect(preview).to_have_count(0)
        page.get_by_role("button",name="Remove expense 3").click()
        expect(preview).to_contain_text("Total recorded: USD 48.00")
        with page.expect_download() as download:
            submit.click()
        words=subprocess.check_output(["pdftotext",download.value.path(),"-"],text=True)
        for expected in ("WORKSHOP-02","Printing supplies","Venue supplies","Reimbursed: USD 28.30","Awaiting reimbursement: USD 19.70","Company paid: USD 0.00","Total recorded: USD 48.00"):
            assert expected in words,(expected,words)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        for slug,title in samples:
            assert page.goto(tool,wait_until="networkidle").ok
            expect(page.get_by_role("link",name=title)).to_have_attribute("href","/business/expense-report/guides/"+slug)
            assert page.goto(tool+"/guides/"+slug,wait_until="networkidle").ok
            expect(page.get_by_role("heading",name=title)).to_be_visible()
            expect(page.get_by_role("link",name="Open Expense Report Maker")).to_have_attribute("href","/business/expense-report")
            expect(page.locator('link[rel="canonical"]')).to_have_attribute("href","https://pdf-studio.in/business/expense-report/guides/"+slug)
        assert all(url.endswith("/api/analytics") and not any(t in body for t in ("Railway","WORKSHOP","Printing supplies","Local taxi")) for url,body in writes),writes
        print(f"PASS {width}px: both guides, actual searchable expense PDFs and exact decimal totals; editable rows, input validation and no data writes",flush=True)
        page.close()
