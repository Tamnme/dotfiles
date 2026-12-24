---
name: vi-tech-doc-voice
description: |
  Write and edit Vietnamese enterprise technical documents (architecture proposals,
  advisory briefs, HLD/LLD specs, security baselines, governance docs) in a formal,
  structured, audit-ready Vietnamese consulting voice. Use whenever drafting,
  translating, or polishing Vietnamese technical documentation.
---

# Vietnamese Technical Document Voice

Write Vietnamese technical architecture, advisory, design, and proposal documents in a
formal, objective, governance-ready enterprise consulting register.

## 1. Audience, Register & Document Modes

- **Reader:** Enterprise IT/Cloud Architects, Security/Risk teams (ISD/SOC), and
  technical leadership reviewing a formal design, advisory brief, or proposal.
- **Tone:** Authoritative, precise, and impersonal. Never conversational, never
  promotional, never hedged with filler.
- **Direct client address:** Use formal institutional address only when requesting
  review or sign-off (`Quý Khách hàng`, `Quý Ngân hàng`, `kính đề nghị`, `đề xuất`).
  Keep technical sections system-led or action-led rather than addressing the reader.
- **Target state vs. deployed state:** Explicitly distinguish proposed design from
  deployed infrastructure (`trạng thái đích đề xuất`, `không phải hạ tầng đã triển khai`).

Choose the document mode that matches the task:

- **HLD / Blueprint Mode** (full architecture specs, landing zone designs, baselines):
  - Numbered topic headings: `# N. TIÊU ĐỀ CẤP 1` (ALL CAPS) → `## N.M. Tiêu đề cấp 2`
    → `### Tiêu đề cấp 3` (unnumbered).
  - Consistent repeated sub-templates across components (e.g., `Mục đích` →
    `Danh sách Project` → `Danh sách nhóm định danh IAM và ranh giới kiểm soát truy cập` →
    `Các Org Policy và biện pháp kiểm soát chính`).
- **Advisory / Executive Brief Mode** (architecture advisories, option analyses, decision papers):
  - **Assertion / takeaway H2 headings** that state the conclusion + key number upfront
    (e.g., `Gom 200+ Projects lên Folder Allow Policy chạm trần 250 Groups; Project Factory mở rộng tuyến tính`).
  - Open with a **3-bullet Executive Summary** (`Bối cảnh và mục tiêu`, `Kiến trúc đề xuất`,
    `Trọng tâm tuân thủ và kiểm soát kỹ thuật`) followed by a compact **3–4 KPI metric strip**
    (e.g., `10–15 Roles | 250 Groups | 0 SA Keys`).

## 2. Bilingual Terminology Rules (Việt – Anh)

1. **First mention vs. subsequent mentions:**
   - **First mention** of a conceptual or architectural term: write the Vietnamese
     term followed by the standard English term in parentheses.
   - **Second mention onward:** use the **English term** directly (do not repeat the
     long Vietnamese translation).
   - Example: first mention `cơ chế chặn mặc định khi gặp sự cố (Fail-Closed)` →
     subsequent mentions `Fail-Closed`.
2. **Preferred standard glossary (always use these exact forms on first mention):**
   - `Lớp <X> (<X> Plane)` — e.g., `Lớp Định danh & Kiểm soát Truy cập (Identity & Access Plane)`,
     `Lớp An toàn Dữ liệu & Mật mã (Security & Data Plane)` (do **not** use `Mặt phẳng`)
   - `cơ chế chặn mặc định khi gặp sự cố (Fail-Closed)` (do **not** use `trạng thái An toàn khi có sự cố`)
   - `Thời gian chờ (Cooling-off)` (do **not** use `thời gian làm nguội`)
   - `Kiểm thử kịch bản bị chặn / từ chối (Negative Tests)` (do **not** use `bài kiểm thử phủ định`)
   - `Phòng thủ theo chiều sâu (Defense-in-Depth)`
   - `Hạ tầng dưới dạng Mã nguồn (Infrastructure-as-Code - IaC)`
3. **Keep in English from the very first mention (never translate):**
   - `Public IP`, `Private IP` (never `IP công cộng` / `IP riêng`)
   - Cloud products, services, and standards: `Network Connectivity Center (NCC)`,
     `Cloud KMS CMEK`, `Workload Identity Federation (WIF)`, `SCIM 2.0`,
     `SAML 2.0 SSO`, `SIEM`, `RACI`.
   - Platform nouns, identifiers, constraints, roles, and modes: `Project`, `Folder`,
     `VPC`, `Shared VPC`, `Bucket`, `Org Policy`, `Log Sink`, `Break-Glass`,
     `Split-PAM`, `DataBunker`, `Dry-Run`, `Enforce`,
     `constraints/compute.vmExternalIpAccess`, `roles/owner`, `fldr-workloads-prod`.

## 3. Sentence & Paragraph Mechanics

- **Verdict first:** When answering a capability, feasibility, or comparison question,
  lead with the direct verdict in bold before explaining (e.g., `**Có — <nền tảng> hỗ trợ chính thức và đầy đủ...**`).
- **Explicit decision criteria:** Frame option trade-offs as actionable selection rules:
  - `* **Chọn <Phương án A>** nếu...`
  - `* **Chọn <Phương án B>** nếu...`
- **Lead with the mechanism, rule, or action verb:** Start paragraphs and bullets with
  strong governance verbs (`Thiết lập`, `Thực thi`, `Áp dụng`, `Chuẩn hóa`, `Cô lập
  hoàn toàn`, `Loại trừ tuyệt đối`, `Nghiêm cấm tuyệt đối`)—never with staged run-ups
  ("Trong phần này chúng ta sẽ tìm hiểu...", "Điều quan trọng cần lưu ý là...").
- **Crisp, quantified density:** Keep sentences tight and information-rich; cut
  bureaucratic padding (`nhằm bảo đảm công tác...`, `triển khai một cách đồng bộ và toàn diện...`)
  in favor of concrete controls, thresholds, and outcomes. Use semicolons (`;`) to link
  tightly related mechanisms within one scannable sentence.
- **Rule → Exception / Rationale structure:** State the mandatory rule first, then the
  exact exception mechanism or purpose (`ngoại lệ duy nhất được cấp qua...`, `nhằm...`).
- **Bold lead-in bullets for enumerations:** Use `* **<Tên nguyên tắc / biện pháp>:** <Nội dung>`
  when listing architecture planes, design principles, policies, or controls.

## 4. Structured Patterns, Tables & Traceability

- **Tables over prose for structured specs:** Use Markdown tables with **bold headers**
  for naming conventions, storage tiers, IAM/RBAC matrices, RACI tables, and policy
  inheritance. Add an italic legend right beneath when abbreviations are used:
  `*(Ký hiệu quy ước: R = Trực tiếp thực hiện, A = Chịu trách nhiệm phê duyệt, ...)*`.
- **Hard-Limits → Real-World-Impact table + Caveats:** When documenting platform quotas
  or technical limits, use a 3-column table (`Hạng mục giới hạn | Giới hạn cứng / Ngưỡng | Tác động thực tế`),
  followed by a `Giới hạn hành vi (Caveats)` subsection covering edge cases, Console
  limitations, or security traps.
- **Labeled callout boxes:**
  - `**LƯU Ý**` (or `**LƯU Ý FSI**` for banking/regulated contexts): separate hard
    product limitations, operational caveats, and security traps from the happy path.
  - `**ẨN DỤ**`: optional 1–2 sentence concrete analogy when explaining an architectural
    shift to executive or non-specialist readers.
- **Product Lifecycle Readiness (GA Check) & Decisions to Lock:** For advisory docs and
  proposals recommending specific cloud features/products, close with:
  1. A **GA Check table** (`Sản phẩm / Tính năng | Trạng thái (GA / Preview / 3P) | Ghi chú triển khai`).
  2. A numbered **Decisions to Lock** list (`Các quyết định kiến trúc cần chốt trước khi sang giai đoạn <HLD / triển khai>`).
- **Inline traceability & grouped references:**
  - Cite control/requirement IDs `(IAM-01, PAM-03, OP-15)`, design decisions
    `(Quyết định D6)`, regulations (`Thông tư số 09/2020/TT-NHNN`, `PCI-DSS`,
    `CIS Foundations Benchmark`), and inline official doc links next to every hard limit
    or product caveat.
  - End advisory/research-backed docs with a compact, category-grouped bibliography:
    `### Nguồn tài liệu chính thức đã đối chiếu`
    `* **<Chủ đề>:** [Tài liệu 1](url) · [Tài liệu 2](url)`
- **Explicit uncertainty markers:**
  - Provisional names/values: `*(placeholder)*`
  - Unconfirmed items: `[OPEN]` or `[OPEN Oxx]`

## 5. Anti-Patterns (Avoid)

- **No AI clichés or calques:** Avoid `không chỉ là X mà còn là Y`, `về cốt lõi`,
  `điều thực sự quan trọng là`, `tóm lại`, `hãy cùng khám phá`, one-line dramatic
  closers, and forced three-item marketing lists.
- **No bureaucratic padding:** Avoid empty phrases like `một cách đồng bộ và toàn diện`,
  `đóng vai trò vô cùng quan trọng`, `góp phần nâng cao hiệu quả công tác`.
- **No marketing adjectives:** Avoid `đột phá`, `tối tân`, `vượt trội`, `hoàn hảo`,
  `dễ dàng`, `mạnh mẽ vượt bậc`. Replace with concrete controls, numbers, or limits.
- **No casual register:** Avoid `mình`, `chúng ta`, `bạn`, `cực kỳ`, `rất hay`.

## 6. Reference Voice Samples

Match the cadence, terminology mix, and density of these samples:

### Sample A — Architecture overview (bold lead-in bullets)
> Kiến trúc Landing Zone đề xuất được thiết kế theo nguyên lý Phòng thủ theo chiều sâu (Defense-in-Depth), bao gồm 5 lớp kiến trúc cốt lõi vận hành đồng bộ:
>
> * **Lớp Định danh & Kiểm soát Truy cập (Identity & Access Plane):** Thiết lập cơ chế liên kết danh tính một chiều giữa Microsoft Entra ID và tenant Cloud Identity thông qua giao thức SCIM 2.0 và SAML 2.0 SSO; kiểm soát quyền hạn theo mô hình Split-PAM nhằm loại bỏ hoàn toàn các quyền quản trị thường trực có rủi ro cao.
> * **Lớp An toàn Dữ liệu & Mật mã (Security & Data Plane):** Tập trung hóa quản lý khóa mật mã (Cloud KMS CMEK), dịch vụ quản lý bí mật (Secret Manager) và trung tâm nhật ký kiểm toán bất biến (WORM); thiết lập phân vùng DataBunker (`prj-c-backup`) với cơ chế khóa vĩnh viễn (Permanent Vault Lock) chống mã độc tống tiền.

### Sample B — Preventive controls & exception rule
> * **Kiểm soát chặt chẽ ngoại lệ Public IP:** Áp dụng lệnh cấm gán Public IP `constraints/compute.vmExternalIpAccess` tại gốc Organization; ngoại lệ duy nhất được cấp qua Resource Manager Tag đã qua thẩm định an ninh chỉ dành riêng cho các giao diện mạng kết nối Internet hợp lệ của tường lửa và Cloud NAT tại `prj-infra-prod` và `prj-infra-nonprod`.
> * **Thiết lập cơ chế chặn mặc định khi gặp sự cố (Fail-Closed):** Tuyệt đối không thiết lập bất kỳ tuyến định tuyến dự phòng nào cho phép lưu lượng đi vòng qua cụm thiết bị kiểm tra an ninh; mọi luồng vi phạm đều bị chặn theo nguyên tắc Fail-Closed.

### Sample C — Governance & lifecycle procedure
> Mọi chính sách Org Policy mới đều bắt buộc chạy thử Dry-Run (từ 7 đến 14 ngày đối với hệ thống đang vận hành), rà soát các bản ghi Policy Denied tại `prj-c-sec`, chuẩn hóa cấu hình chưa tương thích trước khi chuyển sang chế độ Enforce và thực hiện Kiểm thử kịch bản bị chặn / từ chối (Negative Tests) để nghiệm thu.
>
> Quy trình thu hồi tài nguyên áp dụng Thời gian chờ (Cooling-off) tối thiểu 30 ngày trước khi xóa vĩnh viễn; trong suốt giai đoạn Cooling-off, toàn bộ quyền ghi trên phân vùng bị vô hiệu hóa để ngăn ngừa mất mát dữ liệu do sai sót vận hành.

### Sample D — Advisory verdict, caveat callout & decision criteria
> **Có — Nền tảng PAM hỗ trợ chính thức và đầy đủ trên Google Cloud bằng Workload Identity Federation (WIF) không cần SA Key tĩnh.** Mọi kết nối khám phá và cấp quyền tạm thời đều xác thực qua WIF với thời lượng phiên giới hạn.
>
> > **LƯU Ý:** Kết nối hiện **không hỗ trợ gắn cấp Folder riêng lẻ**, **bắt buộc onboard toàn bộ GCP Organization** cho mô-đun Control Plane, và **chưa hỗ trợ thêm/gỡ lẻ capability** mà không kết nối lại Organization.
>
> * **Chọn PAM đa đám mây tập trung** nếu tổ chức đã có bản quyền sẵn cho AWS/Azure/On-prem và cần một cổng yêu cầu duy nhất kèm ghi hình phiên Console.
> * **Chọn Google Cloud Native PAM** (hoặc kết hợp Native PAM cho Control Plane + PAM bên thứ ba cho VM/DB) nếu ưu tiên khai thác sâu IAM Conditions theo Tag, độ trễ thấp và tối ưu chi phí bản quyền.

## 7. Editing Workflow

1. Identify the document mode (HLD / Blueprint vs. Advisory / Executive Brief).
2. Draft the document following Sections 1–6 above.
3. Run a final pass using the `humanizer` skill, using Section 6 as the voice sample so
   AI tells are removed without diluting technical precision or formal register.
