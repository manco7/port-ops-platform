# -*- coding: utf-8 -*-
"""
Port Ops Product Whitepaper Generator
生成正式产品白皮书 Word 文档，用于线下销售拜访
"""
from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

OUT = Path(r"e:\POP\PortOps_Product_Whitepaper.docx")

# -------- 颜色 --------
NAVY = RGBColor(0x0c, 0x4a, 0x6e)
BLUE = RGBColor(0x0e, 0xa5, 0xe9)
SKY = RGBColor(0xba, 0xe6, 0xfd)
PALE = RGBColor(0xf0, 0xf9, 0xff)
GREEN = RGBColor(0x10, 0xb9, 0x81)
AMBER = RGBColor(0xf5, 0x9e, 0x0b)
SLATE = RGBColor(0x47, 0x55, 0x69)
DARK = RGBColor(0x1e, 0x29, 0x3b)
GREY = RGBColor(0x94, 0xa3, 0xb8)
WHITE = RGBColor(0xff, 0xff, 0xff)
RED = RGBColor(0xef, 0x44, 0x44)
INDIGO = RGBColor(0x63, 0x66, 0xf1)

FONT_CN = "Microsoft YaHei"
FONT_EN = "Calibri"


def set_run_font(run, size=10.5, color=DARK, bold=False, name_cn=FONT_CN):
    run.font.name = name_cn
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.bold = bold
    r = run._element
    rPr = r.get_or_add_rPr()
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = OxmlElement('w:rFonts')
        rPr.append(rFonts)
    rFonts.set(qn('w:eastAsia'), name_cn)
    rFonts.set(qn('w:ascii'), name_cn)
    rFonts.set(qn('w:hAnsi'), name_cn)


def add_para(doc, text, size=10.5, color=DARK, bold=False, align=None, space_after=4, indent_first=False, line_spacing=1.4):
    p = doc.add_paragraph()
    if align is not None:
        p.alignment = align
    pf = p.paragraph_format
    pf.space_after = Pt(space_after)
    pf.line_spacing = line_spacing
    if indent_first:
        pf.first_line_indent = Pt(size * 2)
    r = p.add_run(text)
    set_run_font(r, size=size, color=color, bold=bold)
    return p


def add_h1(doc, num, text):
    """章节大标题，带蓝色色块"""
    # 蓝色色块表格做装饰
    tbl = doc.add_table(rows=1, cols=2)
    tbl.autofit = False
    tbl.columns[0].width = Cm(1.2)
    tbl.columns[1].width = Cm(15.8)
    set_cell_fill(tbl.cell(0, 0), NAVY)
    set_cell_fill(tbl.cell(0, 1), PALE)
    # 数字
    c0 = tbl.cell(0, 0).paragraphs[0]
    c0.alignment = WD_ALIGN_PARAGRAPH.CENTER
    tbl.cell(0, 0).vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    r0 = c0.add_run(str(num).zfill(2))
    set_run_font(r0, size=18, color=WHITE, bold=True)
    # 标题
    c1 = tbl.cell(0, 1).paragraphs[0]
    tbl.cell(0, 1).vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    r1 = c1.add_run("  " + text)
    set_run_font(r1, size=16, color=NAVY, bold=True)
    set_cell_margins(tbl.cell(0, 0), 80, 80, 80, 80)
    set_cell_margins(tbl.cell(0, 1), 80, 120, 80, 120)
    # 空段
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(2)


def add_h2(doc, text, color=BLUE):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(4)
    # 左侧色条用字符模拟
    r0 = p.add_run("▍")
    set_run_font(r0, size=14, color=color, bold=True)
    r1 = p.add_run(" " + text)
    set_run_font(r1, size=13, color=NAVY, bold=True)


def add_h3(doc, text, color=BLUE):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run("· " + text)
    set_run_font(r, size=11.5, color=color, bold=True)


def add_bullets(doc, items, size=10.5, color=DARK):
    for it in items:
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Cm(0.6)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.line_spacing = 1.35
        r0 = p.add_run("● ")
        set_run_font(r0, size=size, color=BLUE, bold=True)
        r1 = p.add_run(it)
        set_run_font(r1, size=size, color=color)


def add_quote(doc, text, color=NAVY):
    """高亮引用框（一段灰色背景）"""
    tbl = doc.add_table(rows=1, cols=1)
    tbl.autofit = False
    tbl.columns[0].width = Cm(17.0)
    set_cell_fill(tbl.cell(0, 0), PALE)
    set_cell_border(tbl.cell(0, 0), left_color="0ea5e9", left_size=24)
    p = tbl.cell(0, 0).paragraphs[0]
    r = p.add_run(text)
    set_run_font(r, size=11, color=color, bold=True)
    set_cell_margins(tbl.cell(0, 0), 120, 200, 120, 200)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def set_cell_fill(cell, color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:fill'), "{:02x}{:02x}{:02x}".format(color[0], color[1], color[2]))
    tcPr.append(shd)


def set_cell_margins(cell, top, left, bottom, right):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for k, v in (('top', top), ('left', left), ('bottom', bottom), ('right', right)):
        el = OxmlElement(f'w:{k}')
        el.set(qn('w:w'), str(v))
        el.set(qn('w:type'), 'dxa')
        tcMar.append(el)
    tcPr.append(tcMar)


def set_cell_border(cell, **kwargs):
    """支持 left_color, left_size, top_color..."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = OxmlElement('w:tcBorders')
    for side in ('top', 'left', 'bottom', 'right'):
        color = kwargs.get(f'{side}_color')
        size = kwargs.get(f'{side}_size')
        if not color and not size:
            continue
        el = OxmlElement(f'w:{side}')
        el.set(qn('w:val'), 'single')
        el.set(qn('w:sz'), str(size or 4))
        el.set(qn('w:space'), '0')
        el.set(qn('w:color'), color or "auto")
        tcBorders.append(el)
    tcPr.append(tcBorders)


def add_card_row(doc, cards, col_widths=None, title_color=BLUE):
    """
    cards: [{title, body(list or str), color}]
    一行 N 个卡片
    """
    n = len(cards)
    tbl = doc.add_table(rows=1, cols=n)
    tbl.autofit = False
    total = 17.0
    if not col_widths:
        col_widths = [total / n] * n
    for i, w in enumerate(col_widths):
        tbl.columns[i].width = Cm(w)
    for i, card in enumerate(cards):
        cell = tbl.cell(0, i)
        cell.width = Cm(col_widths[i])
        set_cell_fill(cell, WHITE)
        col = card.get('color', title_color)
        set_cell_border(cell, top_color="{:02x}{:02x}{:02x}".format(col[0], col[1], col[2]), top_size=20,
                        left_color="dbeafe", left_size=4,
                        right_color="dbeafe", right_size=4,
                        bottom_color="dbeafe", bottom_size=4)
        set_cell_margins(cell, 140, 160, 140, 160)
        # 标题
        ptitle = cell.paragraphs[0]
        rt = ptitle.add_run(card['title'])
        set_run_font(rt, size=11, color=col, bold=True)
        ptitle.paragraph_format.space_after = Pt(3)
        # 内容
        body = card.get('body', [])
        if isinstance(body, str):
            body = [body]
        for line in body:
            pp = cell.add_paragraph()
            pp.paragraph_format.space_after = Pt(2)
            pp.paragraph_format.line_spacing = 1.3
            rr = pp.add_run(line)
            set_run_font(rr, size=9.5, color=DARK)
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(4)


def add_flow(doc, items, color=BLUE):
    """流程链：一行多个圆角矩形 + 箭头"""
    n = len(items)
    cells_n = 2 * n - 1  # 节点 + 箭头交替
    tbl = doc.add_table(rows=1, cols=cells_n)
    tbl.autofit = False
    total = 17.0
    node_w = (total - 0.6 * (n - 1)) / n
    for i in range(cells_n):
        if i % 2 == 0:
            tbl.columns[i].width = Cm(node_w)
        else:
            tbl.columns[i].width = Cm(0.6)
    for i, it in enumerate(items):
        idx = i * 2
        cell = tbl.cell(0, idx)
        set_cell_fill(cell, color)
        set_cell_margins(cell, 80, 80, 80, 80)
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(it)
        set_run_font(r, size=10, color=WHITE, bold=True)
        if i < n - 1:
            arrow = tbl.cell(0, idx + 1)
            ap = arrow.paragraphs[0]
            ap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            arrow.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            ar = ap.add_run("➤")
            set_run_font(ar, size=14, color=SLATE, bold=True)
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(4)


def add_page_break(doc):
    doc.add_page_break()


def add_header_footer(doc):
    section = doc.sections[0]
    # 页眉
    header = section.header
    hp = header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hr = hp.add_run("港区智能运营协同平台")
    set_run_font(hr, size=9, color=SLATE)
    # 页脚
    footer = section.footer
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fr = fp.add_run("产品白皮书  ·  仅供客户参考  ·  ")
    set_run_font(fr, size=9, color=SLATE)
    # 页码字段
    add_page_number(fp)


def add_page_number(p):
    fldChar1 = OxmlElement('w:fldChar')
    fldChar1.set(qn('w:fldCharType'), 'begin')
    instrText = OxmlElement('w:instrText')
    instrText.text = "PAGE"
    fldChar2 = OxmlElement('w:fldChar')
    fldChar2.set(qn('w:fldCharType'), 'end')
    run = p.add_run()
    run._element.append(fldChar1)
    run._element.append(instrText)
    run._element.append(fldChar2)
    set_run_font(run, size=9, color=SLATE)


# ======================== 开始生成 ========================
doc = Document()

# 页边距
for section in doc.sections:
    section.top_margin = Cm(2.0)
    section.bottom_margin = Cm(2.0)
    section.left_margin = Cm(2.0)
    section.right_margin = Cm(2.0)

# 默认样式
style = doc.styles['Normal']
style.font.name = FONT_CN
style.font.size = Pt(10.5)
style.element.rPr.rFonts.set(qn('w:eastAsia'), FONT_CN)

# ============== 封面 ==============
for _ in range(3):
    doc.add_paragraph()

ptbl = doc.add_table(rows=1, cols=1)
set_cell_fill(ptbl.cell(0, 0), NAVY)
set_cell_margins(ptbl.cell(0, 0), 600, 400, 600, 400)
ptbl.columns[0].width = Cm(17.0)
c = ptbl.cell(0, 0).paragraphs[0]
c.alignment = WD_ALIGN_PARAGRAPH.CENTER
r1 = c.add_run("港区智能运营协同平台\n")
set_run_font(r1, size=32, color=WHITE, bold=True)
r2 = c.add_run("Port Intelligent Operations Collaboration Platform\n")
set_run_font(r2, size=11, color=SKY)
pp = ptbl.cell(0, 0).add_paragraph()
pp.alignment = WD_ALIGN_PARAGRAPH.CENTER
pp.paragraph_format.space_before = Pt(14)
r3 = pp.add_run("以销售目标为牵引  ·  以调度协同为核心  ·  以财务利润为结果")
set_run_font(r3, size=14, color=WHITE, bold=True)

doc.add_paragraph()
add_para(doc, "—— 产品白皮书 ——", size=14, color=NAVY, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=4)
add_para(doc, "面向港口企业的经营目标、调度协同、作业执行与财务闭环一体化产品",
         size=12, color=SLATE, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=24)

# 信息栏
info = doc.add_table(rows=1, cols=2)
info.autofit = False
info.columns[0].width = Cm(8.5)
info.columns[1].width = Cm(8.5)
for i, (k, v) in enumerate([("产品版本", "V1.0"), ("发布日期", "2026 年 5 月")]):
    cell = info.cell(0, i)
    set_cell_fill(cell, PALE)
    set_cell_margins(cell, 200, 200, 200, 200)
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(f"{k}\n")
    set_run_font(r, size=10, color=SLATE)
    r2 = p.add_run(v)
    set_run_font(r2, size=14, color=NAVY, bold=True)

for _ in range(6):
    doc.add_paragraph()

add_para(doc, "本文档为产品介绍材料，著作权归本公司所有",
         size=9, color=GREY, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=2)
add_para(doc, "未经授权，禁止复制、传播或用于商业用途",
         size=9, color=GREY, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=2)

add_page_break(doc)

# ============== 目录 ==============
add_para(doc, "目  录", size=20, color=NAVY, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=12)

toc_items = [
    ("01", "产品概述 What & Why", "03"),
    ("02", "客户痛点与行业挑战", "04"),
    ("03", "产品定位与核心理念", "05"),
    ("04", "产品全景能力地图", "06"),
    ("05", "八大核心亮点", "07"),
    ("06", "典型业务场景", "12"),
    ("07", "系统集成能力", "13"),
    ("08", "部署方式与技术保障", "14"),
    ("09", "实施路径与服务", "15"),
    ("10", "客户价值总结", "16"),
    ("11", "关于我们 / 合作方式", "17"),
]
for num, title, page in toc_items:
    tbl = doc.add_table(rows=1, cols=3)
    tbl.autofit = False
    tbl.columns[0].width = Cm(1.5)
    tbl.columns[1].width = Cm(13.5)
    tbl.columns[2].width = Cm(2.0)
    set_cell_margins(tbl.cell(0, 0), 60, 60, 60, 60)
    set_cell_margins(tbl.cell(0, 1), 60, 60, 60, 60)
    set_cell_margins(tbl.cell(0, 2), 60, 60, 60, 60)
    c0 = tbl.cell(0, 0).paragraphs[0]
    r0 = c0.add_run(num); set_run_font(r0, size=12, color=BLUE, bold=True)
    c1 = tbl.cell(0, 1).paragraphs[0]
    r1 = c1.add_run(title); set_run_font(r1, size=12, color=DARK)
    c2 = tbl.cell(0, 2).paragraphs[0]
    c2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r2 = c2.add_run("· · ·  " + page); set_run_font(r2, size=10, color=SLATE)

add_page_break(doc)

# ============== 第 1 章 产品概述 ==============
add_h1(doc, 1, "产品概述")

add_h2(doc, "数字化时代港口的关键命题")
add_para(doc,
         "随着货运结构调整、运营成本上升和客户服务要求提高，港口企业正面临从「以吞吐量为中心」向「以经营效益为中心」的全面转型。"
         "传统港区在销售目标制定、生产调度组织、作业过程管控、计费结算以及成本利润核算等环节之间普遍存在割裂，"
         "导致经营指标难以落地、调度决策依赖经验、回款周期偏长、利润可见度低。",
         size=10.5, indent_first=True, line_spacing=1.5)
add_para(doc,
         "「港区智能运营协同平台」是面向港口企业打造的一体化运营管理产品，"
         "围绕销售目标、调度计划、作业执行、计量计费、财务对账和成本利润，构建端到端运营闭环，"
         "支持私有化部署与国产化适配，可独立运行，也可与既有 ERP、财务、地磅、闸口、视频、IoT 等系统深度集成。",
         size=10.5, indent_first=True, line_spacing=1.5)

add_h2(doc, "一句话产品定位")
add_quote(doc, "以销售目标为牵引，以调度计划为核心，以作业执行为主线，以财务利润为结果。")

add_h2(doc, "产品全景闭环")
add_flow(doc, ["销售目标", "调度计划", "车船人机", "作业执行", "计量计费", "财务对账", "成本利润", "经营驾驶舱"])
add_para(doc,
         "该闭环将港口企业从经营层到现场层的关键环节串成一条主线，"
         "让每天的生产活动都有目标支撑，每一笔收入都可追溯，每一单业务都可核算毛利，"
         "为管理层提供从战略到执行的完整数据视图。",
         size=10.5, color=SLATE, indent_first=True, line_spacing=1.5)

add_page_break(doc)

# ============== 第 2 章 客户痛点 ==============
add_h1(doc, 2, "客户痛点与行业挑战")

add_para(doc,
         "我们在与多家港口企业的沟通中，归纳出以下六类典型痛点。"
         "这些痛点跨越销售、调度、作业、财务多个部门，单点系统难以解决，"
         "必须以一体化运营平台的方式重构业务链条。",
         size=10.5, color=SLATE, indent_first=True, line_spacing=1.5, space_after=8)

pains = [
    ("销售生产脱节", "年度销售目标无法直接落到每天的生产计划，营销与生产部门各自做计划，目标无法分解、追踪和复盘。",
     "我们一年做完目标了，但每个月生产到底要干多少，没有人能说清楚。", BLUE),
    ("调度依赖经验", "船舶、车辆、人工、设备的协调依赖电话、微信群和 Excel，计划冲突高发，资源利用率难以提升。",
     "调度员一天接几百个电话，靠经验排班，年轻人接班都很困难。", GREEN),
    ("业务分散管理", "集装箱、散杂货、中转库、废土外运等业务各自有一套规则，缺少统一调度视图。",
     "不同业务分开看没问题，凑在一起谁先用泊位、车辆和班组就成了大问题。", AMBER),
    ("过程不透明", "作业现场情况、车船动态、设备状态主要靠人工汇报，异常发现滞后，责任追溯困难。",
     "现场出问题往往要到结算阶段才发现，根本无法事中纠正。", INDIGO),
    ("计费割裂", "计量、合同、运价、计费、结算、应收、对账各环节使用不同工具，漏计错计、回款慢、对账难。",
     "每个月对账要花一周时间，还经常发现少算的、漏算的、口径不一致的。", RED),
    ("利润看不清", "管理层只能看到吞吐量、收入等表层指标，单船、单票、客户、货种的真实毛利无法计算。",
     "干得多不一定挣得多，但我们现在根本算不出来哪个客户、哪个货种最赚钱。", SLATE),
]
for title, desc, quote, col in pains:
    add_h3(doc, title, color=col)
    add_para(doc, desc, size=10.5, color=DARK, line_spacing=1.45, space_after=2)
    pq = doc.add_paragraph()
    pq.paragraph_format.left_indent = Cm(0.4)
    pq.paragraph_format.space_after = Pt(6)
    rq = pq.add_run("「客户原话」 " + quote)
    set_run_font(rq, size=9.5, color=SLATE)

add_quote(doc, "港口不缺系统，缺的是把经营、调度、作业、财务真正串起来的运营平台。本产品正是面向这一关键命题。")

add_page_break(doc)

# ============== 第 3 章 产品定位 ==============
add_h1(doc, 3, "产品定位与核心理念")

add_h2(doc, "三句话核心理念")
add_card_row(doc, [
    {"title": "目标牵引", "body": "销售目标不再孤立，年度目标自动拆解为月度、日度生产目标，驱动调度计划编制。", "color": BLUE},
    {"title": "协同执行", "body": "车、船、人、设备统一纳入调度视图，跨业务、跨班次、跨部门协同。", "color": GREEN},
    {"title": "结果可见", "body": "从作业量到收入、从收入到成本、从成本到利润，每一步都可追溯、可分析。", "color": AMBER},
])

add_h2(doc, "产品边界")
add_bullets(doc, [
    "本产品聚焦港区运营管理本身，不替代财务核算系统、人事系统或大型 ERP。",
    "本产品可独立运行，也可与既有 ERP、财务、客户、合同、地磅、闸口、视频、IoT、AIS、GPS 等系统集成。",
    "本产品适用于综合性港区、散杂货码头、集装箱码头、中转仓储港区、内河港、物流园港等多种港口业态。",
    "本产品支持私有化部署、本地化部署，可适配国产服务器、操作系统、数据库与中间件。",
])

add_h2(doc, "运营闭环说明")
add_flow(doc, ["销售目标", "调度计划", "作业执行", "计量计费", "成本利润", "经营驾驶舱"])

add_para(doc,
         "上层管理者通过经营驾驶舱看见战略指标完成情况，"
         "调度中心通过统一计划组织资源，"
         "现场班组通过工单完成作业并录入计量，"
         "财务通过自动计费快速生成结算和应收，"
         "成本核算反哺到经营分析，形成完整闭环。",
         size=10.5, color=DARK, indent_first=True, line_spacing=1.5)

add_page_break(doc)

# ============== 第 4 章 全景能力地图 ==============
add_h1(doc, 4, "产品全景能力地图")

add_para(doc,
         "产品按九大业务中心组织，每个中心独立可用，组合形成完整闭环。"
         "客户可按自身优先级选择上线顺序，先解决最痛的环节，再逐步扩展。",
         size=10.5, color=SLATE, indent_first=True, line_spacing=1.5, space_after=8)

# 3行3列
modules = [
    [("经营驾驶舱", "总经理驾驶舱、调度中心驾驶舱、IOC综合态势、业务全景看板", BLUE),
     ("销售经营中心", "客户管理、合同管理、运价管理、销售目标管理、经营分析", GREEN),
     ("运营调度中心", "调度计划管理、船舶协同、车辆调度、车船匹配、交通效率", AMBER)],
    [("作业管理中心", "作业工单、装船管理、堆场作业、作业计量", INDIGO),
     ("货种业务中心", "集装箱、散杂货、中转库、场地租赁、废土外运", SLATE),
     ("财务结算中心", "自动计费、结算管理、电子账单、财务对接、应收账款、银行对账", RED)],
    [("成本管理中心", "作业成本、人工成本、设备成本、能源成本、单票毛利分析", BLUE),
     ("IoT与视频中心", "设备监控、AI视频告警、地图态势、传感器接入", GREEN),
     ("安全作业中心", "安全管理中心、隐患闭环、风险预警、现场监管", AMBER)],
]
for row in modules:
    add_card_row(doc, [{"title": t, "body": [b], "color": c} for t, b, c in row], col_widths=[5.67, 5.67, 5.66])

add_quote(doc, "九大业务中心覆盖港区从经营到现场的全部关键节点。模块化设计，按需上线，灵活扩展。")

add_page_break(doc)

# ============== 第 5 章 八大核心亮点 ==============
add_h1(doc, 5, "八大核心亮点")

highlights = [
    ("亮点一", "销售目标驱动生产计划", BLUE,
     ["按货种、客户、合同分别制定年度销售目标，输出年度目标收入预测。",
      "支持旺季权重设置，将年度目标自动拆解为 12 个月的月度目标。",
      "月度目标按工作日均摊为日度目标，作为调度计划的生产基准。",
      "实际完成数据反哺经营分析，自动计算目标达成率。"],
     "让销售不再只是签合同，生产不再只是被动接单，而是形成目标牵引的运营体系。",
     ["年度目标可执行率提升 30% 以上", "月度生产计划制定时间从 3 天缩短到半天",
      "经营指标透明度大幅提升"]),
    ("亮点二", "多业务调度计划（白班 + 夜班）", GREEN,
     ["支持按业务类型分别编制调度计划：集装箱、散杂货、中转库、废土外运。",
      "白班、夜班分开管理，夜班可承接白班未完成任务自动续作。",
      "每个调度计划集成船舶任务、设备配置、车辆调度、人工排班、时窗管理。",
      "草稿、审批、执行、完成四态流转，过程可追溯。"],
     "不是通用排班表，而是针对港口不同业务流程设计的专业调度产品。",
     ["调度员日均处理任务能力提升 50%", "计划冲突下降 60% 以上",
      "跨班次工作交接更顺畅"]),
    ("亮点三", "车船人机统一调度", AMBER,
     ["船舶到港预报、靠泊确认、作业进度、离港跟踪全流程协同。",
      "车辆按车型、车队、任务路线、时窗精细化调度。",
      "人工按班组、岗位、班次、岗位人数统一排班，关联调度计划。",
      "设备按泊位、操作员、状态（待命、作业中、检修）统一管理。"],
     "把港区里最复杂的资源统一纳入调度视图，减少电话、微信群、Excel 协调。",
     ["泊位利用率提升 10-15%", "设备空转时间下降",
      "班组工时利用率显著提高"]),
    ("亮点四", "港区现场态势可视化", INDIGO,
     ["船舶追踪地图：锚地船舶、可调配船舶、离港船舶动态可视。",
      "车辆实况地图：不同业务车型、主干道与分支道路交通态势。",
      "集装箱堆场地图、筒仓存储可视化，库存与作业实时联动。",
      "IOC 综合态势：港区整体运行一屏掌握。"],
     "调度员看现场，高层看态势，客户看进度，沟通效率显著提升。",
     ["异常发现时间缩短 60% 以上", "现场调度反应速度大幅提升",
      "管理层决策更直观"]),
    ("亮点五", "作业执行闭环", SLATE,
     ["调度计划审批后自动生成作业工单，明确船舶、货种、班组、设备和时段。",
      "现场作业进度实时回传，调度员可干预、可调整。",
      "作业完成后必须录入计量数据，作为计费和结算依据。",
      "异常事件可记录、可处理、可追溯，支撑过程复盘。"],
     "从计划到工单，从工单到计量，现场执行可追踪、不脱节。",
     ["计划执行率显著提升", "现场计量数据准确性提高",
      "过程异常可量化分析"]),
    ("亮点六", "计费结算闭环", RED,
     ["合同规则与运价标准统一维护，支持阶梯计价、固定计价等多种模式。",
      "作业完成 + 计量确认后，系统自动生成费用记录。",
      "费用记录批量汇总为结算单，支持客户确认、电子账单推送。",
      "应收账款管理：已收、部分收、未收、逾期清晰可见。",
      "银行流水自动匹配发票和结算单，支持手动核销和批量核销。"],
     "作业量自动转收入，减少漏计错计，提升回款效率。",
     ["计费结算工作量下降 70%", "对账周期从 7 天缩短到 1 天",
      "回款周期缩短 15-30 天"]),
    ("亮点七", "成本利润透明", BLUE,
     ["按作业单核算人工、设备、能源、其他成本。",
      "单票毛利核算：营收 - 成本 = 毛利，毛利率自动计算。",
      "按客户、货种、船舶、合同维度分析利润结构。",
      "成本利润数据同步至总经理驾驶舱，支撑经营决策。"],
     "港口以前看「干了多少」，现在还要看「赚了多少」。",
     ["管理层利润可见度从月度提升到单票", "客户/货种结构优化决策依据更充分",
      "经营复盘效率显著提升"]),
    ("亮点八", "经营驾驶舱（多视角）", GREEN,
     ["总经理驾驶舱：营收、吞吐量、毛利、安全、目标完成率一屏概览。",
      "调度中心驾驶舱：今日作业、车辆、泊位、道路、异常实时聚合。",
      "IOC 综合态势：港区整体运行状态、安全态势、外部信息融合。",
      "业务全景看板：从预报、靠泊、作业、计量、计费、结算到完结的全流程看板。"],
     "基层看任务，中层看协同，高层看经营，不同角色各取所需。",
     ["关键指标决策周期缩短", "管理层会议汇报准备时间下降 80%",
      "数据从「事后回顾」转为「实时驱动」"]),
]

for idx, (label, title, color, abilities, value, benefits) in enumerate(highlights, start=1):
    add_h2(doc, f"{label}：{title}", color=color)
    add_para(doc, "产品能力", size=10.5, color=color, bold=True, space_after=2)
    add_bullets(doc, abilities)
    add_para(doc, "客户价值", size=10.5, color=color, bold=True, space_after=2)
    pv = doc.add_paragraph()
    pv.paragraph_format.left_indent = Cm(0.6)
    pv.paragraph_format.space_after = Pt(4)
    rv = pv.add_run("「" + value + "」")
    set_run_font(rv, size=10.5, color=NAVY, bold=True)
    add_para(doc, "可量化收益", size=10.5, color=color, bold=True, space_after=2)
    for b in benefits:
        pp = doc.add_paragraph()
        pp.paragraph_format.left_indent = Cm(0.6)
        pp.paragraph_format.space_after = Pt(2)
        r0 = pp.add_run("◆ ")
        set_run_font(r0, size=10, color=AMBER, bold=True)
        r1 = pp.add_run(b)
        set_run_font(r1, size=10.5, color=DARK)
    # 每两个亮点换一页（除了最后一个）
    if idx % 2 == 0 and idx < len(highlights):
        add_page_break(doc)

add_page_break(doc)

# ============== 第 6 章 典型业务场景 ==============
add_h1(doc, 6, "典型业务场景")

scenarios = [
    ("综合性港区（多货种、多业务并存）",
     "适用对象：同时经营散杂货、集装箱、中转仓储、场地租赁的中大型港口企业。",
     "核心价值：用一个平台统一调度多种业务，避免不同业务争抢泊位、设备、车辆和班组资源。"),
    ("散杂货码头（煤炭、矿石、粮食）",
     "适用对象：以散货装卸为主的专业码头。",
     "核心价值：泊位、门机、抓斗、皮带机、散货车、堆场端到端协同，按目标吨位组织班组与车辆。"),
    ("集装箱码头",
     "适用对象：以 TEU 吞吐为核心 KPI 的集装箱码头。",
     "核心价值：岸桥、龙门吊、集卡、箱区一体化调度，进出口箱与空箱调拨可视化。"),
    ("中转仓储港区",
     "适用对象：以仓储、中转为主营业务的港区。",
     "核心价值：入库、出库、库内移库、车辆预约、单证跟单、库存与调度联动。"),
    ("废土 / 砂石 / 建材外运管理",
     "适用对象：承接城市基建废土外运、砂石建材运输业务的港区。",
     "核心价值：泥头车时窗管理、取土点与消纳点配对、车次限额、外包车队安全管控。"),
    ("多港区集团化运营",
     "适用对象：拥有多个码头或港区的集团型港口企业。",
     "核心价值：支持单港区独立运营，集团层可汇总形成统一经营驾驶舱与对标分析。"),
]
for title, target, value in scenarios:
    add_h3(doc, title, color=BLUE)
    add_para(doc, target, size=10.5, color=SLATE, line_spacing=1.4, space_after=2)
    add_para(doc, "核心价值：" + value.replace("核心价值：", ""), size=10.5, color=DARK, line_spacing=1.45, space_after=6)

add_page_break(doc)

# ============== 第 7 章 系统集成能力 ==============
add_h1(doc, 7, "系统集成能力")

add_h2(doc, "上下游系统集成")
add_card_row(doc, [
    {"title": "上游业务系统", "body": ["销售管理系统", "客户管理 CRM", "合同管理系统", "运价系统", "招标系统"], "color": BLUE},
    {"title": "下游财务系统", "body": ["用友 / 金蝶 / 浪潮 ERP", "财务核算系统", "银行企业网银", "微信/支付宝商户", "电子发票平台"], "color": GREEN},
])

add_h2(doc, "外围设备与现场系统")
add_card_row(doc, [
    {"title": "设备类", "body": ["地磅、闸口、雷达", "门机、岸桥、龙门吊 SCADA", "皮带机、装船机控制系统", "叉车 / AGV 调度系统"], "color": AMBER},
    {"title": "视频与定位", "body": ["视频监控（NVR / VMS）", "AI 视频识别盒", "AIS 船舶定位", "GPS / 北斗车辆定位"], "color": INDIGO},
    {"title": "IoT 与环保", "body": ["温湿度、噪声、扬尘传感器", "能耗与电表", "气象站", "燃油加注监控"], "color": SLATE},
])

add_h2(doc, "集成方式")
add_bullets(doc, [
    "标准 RESTful API：业务系统集成首选，支持鉴权和速率限制。",
    "消息中间件：支持 Kafka / RocketMQ / RabbitMQ，用于异步事件订阅。",
    "数据库视图 / 中间表：对接老旧系统时的快速集成方式。",
    "文件交换：支持 CSV / Excel / XML 文件批量导入导出。",
    "硬件协议：支持 Modbus、OPC UA、MQTT、SDK 等设备协议。",
])

add_quote(doc, "我们不要求客户推倒既有系统，而是用标准化集成能力把现有资产保护起来，平滑过渡。")

add_page_break(doc)

# ============== 第 8 章 部署与技术保障 ==============
add_h1(doc, 8, "部署方式与技术保障")

add_h2(doc, "部署模式")
add_card_row(doc, [
    {"title": "本地私有化", "body": ["部署在港区生产网络", "数据不出港，安全可控", "适合大型港口"], "color": BLUE},
    {"title": "专网部署", "body": ["部署在集团专网", "支持多港区共享", "适合集团客户"], "color": GREEN},
    {"title": "混合部署", "body": ["核心生产模块本地化", "可视化与分析模块上云", "灵活组合"], "color": AMBER},
])

add_h2(doc, "国产化与信创适配")
add_bullets(doc, [
    "操作系统：支持麒麟、统信 UOS、欧拉等国产操作系统。",
    "数据库：支持达梦、人大金仓、openGauss、PostgreSQL 等。",
    "中间件：支持东方通、宝兰德等国产中间件。",
    "服务器：支持鲲鹏、海光、飞腾等国产芯片服务器。",
    "已具备完整的信创适配能力，可满足国资委、央企、国企信息化合规要求。",
])

add_h2(doc, "数据安全与高可用")
add_bullets(doc, [
    "网络隔离：生产网、办公网、外网分层部署，遵循等保 2.0 要求。",
    "数据加密：传输 TLS 加密，敏感数据存储加密。",
    "权限控制：基于角色 + 数据权限的细粒度访问控制，操作审计日志全留痕。",
    "备份恢复：支持每日全量 + 每小时增量备份，关键数据异地容灾。",
    "高可用：核心服务支持集群部署，单节点故障自动切换。",
])

add_page_break(doc)

# ============== 第 9 章 实施路径与服务 ==============
add_h1(doc, 9, "实施路径与服务")

add_h2(doc, "三阶段实施路径")
add_card_row(doc, [
    {"title": "第一阶段：运营闭环上线（3-6 个月）",
     "body": ["销售目标管理", "调度计划管理", "作业工单", "计量、自动计费、结算", "总经理驾驶舱"],
     "color": BLUE},
    {"title": "第二阶段：可视化增强（3-6 个月）",
     "body": ["船舶追踪地图", "车辆实况地图", "堆场 / 筒仓可视化", "IoT 视频接入", "安全告警闭环"],
     "color": GREEN},
    {"title": "第三阶段：智能优化（6-12 个月）",
     "body": ["运力预测与产能仿真", "自动排班算法", "车船匹配优化", "利润预测", "集团驾驶舱"],
     "color": AMBER},
])

add_h2(doc, "实施服务内容")
add_bullets(doc, [
    "需求调研：与客户业务部门联合梳理调度、作业、计费、对账等核心流程。",
    "蓝图设计：输出适配客户的业务蓝图、组织架构、权限模型、数据模型。",
    "实施部署：标准化部署、参数配置、数据初始化、接口对接。",
    "培训交付：分角色培训（管理层、调度员、班组长、财务、IT），含操作手册和录屏。",
    "上线陪跑：上线初期现场陪跑 2-4 周，确保业务平稳切换。",
    "运维支持：标准 5×8 / 7×24 运维支持方案可选，含远程响应、季度健康检查。",
])

add_h2(doc, "实施周期参考")
add_para(doc,
         "单一港区端到端实施周期通常为 6-12 个月，"
         "若客户仅上线核心调度计划和计费结算模块，可在 3 个月内完成上线试运行。"
         "实际周期取决于现场系统集成复杂度、数据迁移工作量与客户决策速度。",
         size=10.5, color=DARK, line_spacing=1.5)

add_page_break(doc)

# ============== 第 10 章 客户价值总结 ==============
add_h1(doc, 10, "客户价值总结")

add_h2(doc, "五大可衡量价值")
add_card_row(doc, [
    {"title": "调度效率", "body": ["调度员日处理任务能力 +50%", "计划冲突 -60%", "泊位利用率 +10-15%"], "color": BLUE},
    {"title": "目标落地", "body": ["年度目标可执行率 +30%", "月度计划制定时间 -80%", "经营透明度大幅提升"], "color": GREEN},
    {"title": "收入回款", "body": ["计费结算工作量 -70%", "对账周期从 7 天到 1 天", "回款周期缩短 15-30 天"], "color": AMBER},
])
add_card_row(doc, [
    {"title": "成本利润", "body": ["利润可见度提升到单票级", "成本核算更精细", "客户/货种结构可量化优化"], "color": INDIGO},
    {"title": "管理决策", "body": ["驾驶舱实时驱动决策", "汇报准备时间 -80%", "异常发现时间 -60%"], "color": RED},
], col_widths=[8.5, 8.5])

add_h2(doc, "五句营销总结")
summary = [
    "目标牵引：销售目标驱动每日生产计划。",
    "资源协同：车、船、人、设备统一调度。",
    "过程可控：作业、交通、设备、安全实时可见。",
    "收入闭环：计量、计费、结算、对账贯通。",
    "利润透明：单票、单船、客户毛利可分析。",
]
for s in summary:
    pp = doc.add_paragraph()
    pp.paragraph_format.left_indent = Cm(0.4)
    pp.paragraph_format.space_after = Pt(4)
    r0 = pp.add_run("◆ ")
    set_run_font(r0, size=12, color=BLUE, bold=True)
    r1 = pp.add_run(s)
    set_run_font(r1, size=11, color=DARK, bold=True)

add_quote(doc, "让港区运营从「人工协调」升级为「目标驱动、协同执行、数据决策」。")

add_page_break(doc)

# ============== 第 11 章 关于我们 / 合作方式 ==============
add_h1(doc, 11, "关于我们与合作方式")

add_h2(doc, "我们是谁")
add_para(doc,
         "我们是专注于港口、物流、智慧园区领域的数字化产品与服务提供商。"
         "核心团队来自港口企业、信息化集成商和大型互联网技术公司，"
         "深耕港区业务多年，理解港口调度、计费、财务、设备、安全等各个环节的实际诉求，"
         "并基于这些实战经验沉淀出本产品。",
         size=10.5, indent_first=True, line_spacing=1.5)

add_h2(doc, "我们的优势")
add_bullets(doc, [
    "深度行业理解：核心团队具备多年港口运营和信息化经验。",
    "成熟产品基础：核心模块已成型，避免客户从零定制开发。",
    "灵活交付方式：支持私有化部署、定制化扩展、与既有系统深度集成。",
    "持续演进能力：从基础信息化向 AI 智能调度、运力预测、利润预测演进。",
    "全国服务能力：可提供售前调研、实施部署、运维支持等全周期服务。",
])

add_h2(doc, "合作方式")
add_card_row(doc, [
    {"title": "直接采购",
     "body": ["港口企业直接采购产品", "标准实施 + 培训 + 运维", "适合单港区或集团客户"],
     "color": BLUE},
    {"title": "战略共建",
     "body": ["与客户联合定制扩展模块", "共享行业最佳实践", "深度合作长期共赢"],
     "color": GREEN},
    {"title": "招商代理",
     "body": ["欢迎集成商、咨询公司合作", "区域代理 / 行业代理", "丰厚返佣与培训支持"],
     "color": AMBER},
])

add_h2(doc, "联系我们")
ct = doc.add_table(rows=1, cols=1)
set_cell_fill(ct.cell(0, 0), NAVY)
set_cell_margins(ct.cell(0, 0), 250, 300, 250, 300)
ct.columns[0].width = Cm(17.0)
for label, val in [
    ("销售咨询", "[姓名 / 职务]    电话：____________    微信：____________"),
    ("商务合作", "邮箱：________________________"),
    ("公司地址", "____________________________"),
    ("官方网站", "____________________________"),
]:
    p = ct.cell(0, 0).add_paragraph() if label != "销售咨询" else ct.cell(0, 0).paragraphs[0]
    p.paragraph_format.space_after = Pt(4)
    r0 = p.add_run(f"{label}：")
    set_run_font(r0, size=11, color=SKY, bold=True)
    r1 = p.add_run(val)
    set_run_font(r1, size=11, color=WHITE)

doc.add_paragraph()
add_para(doc, "—— 期待与您共同构建港区智能运营新模式 ——",
         size=12, color=NAVY, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=4)
add_para(doc, "港区智能运营协同平台  ·  让港口运营更智能、更高效、更透明",
         size=10.5, color=SLATE, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=4)

# 页眉页脚
add_header_footer(doc)

doc.save(OUT)
print("OK:", OUT)
