#!/usr/bin/env python3
"""从 PDF 或 DOCX 中抽取纯文本到标准输出，供本地资料缓存检索使用。

仅用于本地研究（.reference/），不随项目发布。
依赖（按文件类型任选其一）：
- PDF：PyMuPDF（import fitz）
- DOCX：python-docx（import docx）
用法：python scripts/reference-extract.py <pdf|docx> <file>
"""
from __future__ import annotations

import sys


def extract_pdf(path: str) -> str:
    try:
        import fitz
    except ImportError as error:
        raise RuntimeError("缺少 PyMuPDF（pip install pymupdf）") from error
    document = fitz.open(path)
    parts: list[str] = []
    for number, page in enumerate(document, start=1):
        parts.append(f"\n\n=== Page {number} ===\n\n")
        parts.append(page.get_text("text"))
    return "".join(parts).strip() + "\n"


def extract_docx(path: str) -> str:
    try:
        import docx
    except ImportError as error:
        raise RuntimeError("缺少 python-docx（pip install python-docx）") from error
    document = docx.Document(path)
    lines = [paragraph.text for paragraph in document.paragraphs]
    for table in document.tables:
        for row in table.rows:
            lines.append(" | ".join(cell.text for cell in row.cells))
    return "\n".join(line for line in lines if line.strip()).strip() + "\n"


def main() -> int:
    if len(sys.argv) != 3 or sys.argv[1] not in {"pdf", "docx"}:
        print("用法：python scripts/reference-extract.py <pdf|docx> <file>", file=sys.stderr)
        return 2
    sys.stdout.reconfigure(encoding="utf-8")
    mode, path = sys.argv[1], sys.argv[2]
    try:
        text = extract_pdf(path) if mode == "pdf" else extract_docx(path)
    except Exception as error:  # noqa: BLE001
        print(f"文本抽取失败：{error}", file=sys.stderr)
        return 1
    sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
