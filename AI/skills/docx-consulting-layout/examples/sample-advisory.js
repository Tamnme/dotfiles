"use strict";

const path = require("path");
const L = require("../lib/layout.js");

const theme = L.createTheme({
  primary: "1A73E8",
  consultantName: "Cloud Architecture Advisory",
  clientName: "Enterprise Client",
  footerTitle: "Cloud Landing Zone — Architecture Advisory",
});

const doc = L.createDocument({
  theme,
  sections: [
    L.buildCoverSection({
      theme,
      eyebrow: "ARCHITECTURE ADVISORY",
      title: "Kiến trúc Phân quyền IAM, Guardrails & Quản trị Tuân thủ",
      subtitle: "Tài liệu tham chiếu trạng thái đích đề xuất cho Cloud Landing Zone",
      preparedFor: "Enterprise Client",
      metaLines: ["Phiên bản: v1.0", "Ngày cập nhật: 06/12/2026"],
    }),
    L.buildContentSection({
      theme,
      children: [
        L.docControlTable({
          theme,
          version: "v1.0",
          date: "06/12/2026",
          scope: "Kiến trúc IAM, Guardrails, PAM, WIF và Kiểm soát Tuân thủ",
        }),
        L.spacer(160),
        ...L.tocBlock({ theme }),
        L.spacer(160),
        L.h2("Tóm tắt Điều hành: Kiến trúc IAM tinh gọn, không khóa tĩnh và sẵn sàng kiểm toán", theme),
        L.p(
          "Tài liệu này đề xuất kiến trúc **Lớp Định danh & Kiểm soát Truy cập (Identity & Access Plane)** theo nguyên lý Phòng thủ theo chiều sâu (Defense-in-Depth), loại bỏ 100% `Service Account Key` tĩnh và áp dụng **cơ chế chặn mặc định khi gặp sự cố (Fail-Closed)**.",
          theme
        ),
        L.bullet("Bối cảnh và mục tiêu", "Chuẩn hóa từ ~200 bộ quyền phân mảnh còn **10–15 Role chuẩn** tái sử dụng.", theme),
        L.bullet("Kiến trúc đề xuất", "Cấp phát tự động qua Terraform Project Factory; phân tách **Public IP** và **Private IP** rõ ràng.", theme),
        L.bullet("Trọng tâm tuân thủ", "Áp dụng **Thời gian chờ (Cooling-off)** 30 ngày trước khi xóa tài nguyên và **Kiểm thử kịch bản bị chặn / từ chối (Negative Tests)** trước khi bật `Enforce`.", theme),
        L.spacer(120),
        L.kpiStrip({
          theme,
          items: [
            { value: "10–15", label: "Role chuẩn", detail: "Rút gọn từ ~200 bộ quyền rời rạc" },
            { value: "250", label: "Trần cứng Groups", detail: "Giới hạn mỗi IAM Allow Policy" },
            { value: "0", label: "SA Key tĩnh", detail: "100% xác thực qua WIF" },
            { value: "30 ngày", label: "Cooling-off", detail: "Chống xóa nhầm tài nguyên" },
          ],
        }),
      ],
    }),
    L.buildChapterDividerSection({
      theme,
      number: "01",
      title: "Guardrails, Ngoại lệ Org Policy & Trạng thái Sẵn sàng",
      summary: "Kiểm soát ngoại lệ theo Tag có thời hạn, cô lập rủi ro theo nguyên tắc Fail-Closed và đối chiếu GA Check.",
    }),
    L.buildContentSection({
      theme,
      children: [
        L.h2("Cấp ngoại lệ Org Policy theo Tag có thời hạn thay vì mở quyền toàn cục", theme),
        L.p(
          "**Có — Conditional Org Policy kết hợp Resource Manager Tag đáp ứng đầy đủ yêu cầu ngoại lệ có kiểm soát.** Mọi ngoại lệ đều gắn phạm vi từng Project cụ thể và tự động thu hồi khi hết hạn.",
          theme
        ),
        L.calloutBox({
          theme,
          label: "ẨN DỤ",
          variant: "info",
          body: "Thay vì phát một chiếc chìa khóa vạn năng mở mọi cửa trong tòa nhà, cơ chế Tag ngoại lệ chỉ cấp thẻ ra vào tạm thời cho đúng một phòng trong khung giờ đã phê duyệt.",
        }),
        L.spacer(120),
        L.h3("Cấu hình mẫu IAM Deny Policy với exceptionPrincipals", theme),
        L.codeBlock({
          theme,
          language: "JSON",
          code: `{\n  "rules": [\n    {\n      "denyRule": {\n        "deniedPrincipals": ["principalSet://goog/public:all"],\n        "exceptionPrincipals": ["principalSet://goog/group/grp-sec-breakglass@example.com"],\n        "deniedPermissions": ["logging.googleapis.com/sinks.delete"]\n      }\n    }\n  ]\n}`,
        }),
        L.spacer(120),
        L.calloutBox({
          theme,
          label: "LƯU Ý",
          variant: "warn",
          body: "Mọi chính sách mới bắt buộc chạy thử **Dry-Run** 7–14 ngày và vượt qua **Negative Tests** trước khi chuyển sang chế độ `Enforce`.",
        }),
        L.spacer(120),
        L.h3("Kiểm chứng trạng thái vòng đời sản phẩm (GA Check)", theme),
        L.dataTable({
          theme,
          headers: ["Thành phần kiến trúc", "Trạng thái", "Ghi chú triển khai"],
          colRatios: [2.6, 1.3, 4.1],
          statusCol: 1,
          rows: [
            ["Workload Identity Federation (WIF)", "GA", "Loại bỏ hoàn toàn SA Key tĩnh; hỗ trợ OIDC/AWS/Azure."],
            ["Conditional Org Policy + Tags", "GA", "Ưu tiên `matchTagId` để chống xóa/tạo lại Tag trùng tên."],
            ["New Feature X (Example)", "Preview", "Chỉ thử nghiệm tại `fldr-sandbox`, chưa bật trên Production."],
            ["Static SA JSON Keys", "Blocked", "Cấm mặc định bằng `iam.disableServiceAccountKeyCreation`."],
          ],
        }),
        L.spacer(140),
        L.h3("Nguồn tài liệu chính thức đã đối chiếu", theme),
        ...L.referencesList({
          theme,
          groups: [
            {
              category: "IAM & Guardrails",
              links: [
                { label: "IAM Quotas & Limits", url: "https://docs.cloud.google.com/iam/quotas" },
                { label: "IAM Deny Policies", url: "https://docs.cloud.google.com/iam/docs/deny-overview" },
                { label: "Scope Org Policies with Tags", url: "https://docs.cloud.google.com/organization-policy/scope-policies" },
              ],
            },
          ],
        }),
      ],
    }),
  ],
});

const outFile = process.argv[2] || path.join("/tmp", "sample-advisory.docx");
L.saveDocx(doc, outFile).then((saved) => console.log("Generated:", saved));
