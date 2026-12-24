# Reference Voice Samples — Vietnamese Technical Documents

Use these samples to calibrate cadence, Việt – Anh terminology mix, and sentence density when drafting, and pass this file as the voice reference during the final `humanizer` pass.

## Sample A — Architecture overview (bold lead-in bullets)

> Kiến trúc Landing Zone đề xuất được thiết kế theo nguyên lý Phòng thủ theo chiều sâu (Defense-in-Depth), bao gồm 5 lớp kiến trúc cốt lõi vận hành đồng bộ:
>
> * **Lớp Định danh & Kiểm soát Truy cập (Identity & Access Plane):** Thiết lập cơ chế liên kết danh tính một chiều giữa Microsoft Entra ID và tenant Cloud Identity thông qua giao thức SCIM 2.0 và SAML 2.0 SSO; kiểm soát quyền hạn theo mô hình Split-PAM nhằm loại bỏ hoàn toàn các quyền quản trị thường trực có rủi ro cao.
> * **Lớp An toàn Dữ liệu & Mật mã (Security & Data Plane):** Tập trung hóa quản lý khóa mật mã (Cloud KMS CMEK), dịch vụ quản lý bí mật (Secret Manager) và trung tâm nhật ký kiểm toán bất biến (WORM); thiết lập phân vùng DataBunker (`prj-c-backup`) với cơ chế khóa vĩnh viễn (Permanent Vault Lock) chống mã độc tống tiền.

## Sample B — Preventive controls & exception rule

> * **Kiểm soát chặt chẽ ngoại lệ Public IP:** Áp dụng lệnh cấm gán Public IP `constraints/compute.vmExternalIpAccess` tại gốc Organization; ngoại lệ duy nhất được cấp qua Resource Manager Tag đã qua thẩm định an ninh chỉ dành riêng cho các giao diện mạng kết nối Internet hợp lệ của tường lửa và Cloud NAT tại `prj-infra-prod` và `prj-infra-nonprod`.
> * **Thiết lập cơ chế chặn mặc định khi gặp sự cố (Fail-Closed):** Tuyệt đối không thiết lập bất kỳ tuyến định tuyến dự phòng nào cho phép lưu lượng đi vòng qua cụm thiết bị kiểm tra an ninh; mọi luồng vi phạm đều bị chặn theo nguyên tắc Fail-Closed.

## Sample C — Governance & lifecycle procedure

> Mọi chính sách Org Policy mới đều bắt buộc chạy thử Dry-Run (từ 7 đến 14 ngày đối với hệ thống đang vận hành), rà soát các bản ghi Policy Denied tại `prj-c-sec`, chuẩn hóa cấu hình chưa tương thích trước khi chuyển sang chế độ Enforce và thực hiện Kiểm thử kịch bản bị chặn / từ chối (Negative Tests) để nghiệm thu.
>
> Quy trình thu hồi tài nguyên áp dụng Thời gian chờ (Cooling-off) tối thiểu 30 ngày trước khi xóa vĩnh viễn; trong suốt giai đoạn Cooling-off, toàn bộ quyền ghi trên phân vùng bị vô hiệu hóa để ngăn ngừa mất mát dữ liệu do sai sót vận hành.

## Sample D — Advisory verdict, caveat callout & decision criteria

> **Có — Nền tảng PAM hỗ trợ chính thức và đầy đủ trên Google Cloud bằng Workload Identity Federation (WIF) không cần SA Key tĩnh.** Mọi kết nối khám phá và cấp quyền tạm thời đều xác thực qua WIF với thời lượng phiên giới hạn.
>
> > **LƯU Ý:** Kết nối hiện **không hỗ trợ gắn cấp Folder riêng lẻ**, **bắt buộc onboard toàn bộ GCP Organization** cho mô-đun Control Plane, và **chưa hỗ trợ thêm/gỡ lẻ capability** mà không kết nối lại Organization.
>
> * **Chọn PAM đa đám mây tập trung** nếu tổ chức đã có bản quyền sẵn cho AWS/Azure/On-prem và cần một cổng yêu cầu duy nhất kèm ghi hình phiên Console.
> * **Chọn Google Cloud Native PAM** (hoặc kết hợp Native PAM cho Control Plane + PAM bên thứ ba cho VM/DB) nếu ưu tiên khai thác sâu IAM Conditions theo Tag, độ trễ thấp và tối ưu chi phí bản quyền.
