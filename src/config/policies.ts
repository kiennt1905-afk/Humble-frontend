/**
 * Cấu hình nội dung Chính sách bảo hành đổi trả, Hướng dẫn bảo quản & Hướng dẫn đo size.
 */
export const policiesConfig = {
  warrantyAndReturn: [
    {
      title: "Thời hạn & Hình thức đổi hàng",
      detail:
        "Hỗ trợ đổi size, đổi màu hoặc đổi sang sản phẩm khác (bằng hoặc cao hơn giá trị sản phẩm cũ) 01 lần duy nhất trong vòng 07 ngày kể từ thời điểm nhận hàng thành công.",
    },
    {
      title: "Điều kiện áp dụng đổi trả",
      detail:
        "Sản phẩm còn nguyên trạng thái ban đầu: đầy đủ tag giấy, nhãn dệt, chưa qua sử dụng hay giặt ủi, không bám bẩn, không biến dạng hoặc ám mùi lạ. Quý khách vui lòng quay video mở hộp (unboxing) liền mạch, không cắt ghép để được đối chiếu nhanh nhất.",
    },
    {
      title: "Chính sách bảo hành lỗi sản xuất",
      detail:
        "Đối với lỗi kỹ thuật từ nhà sản xuất (bung đường chỉ, lỗi hình in/thêu đính, lỗi dây rút hạt hoặc giao nhầm màu/size), Humble Narcissist chịu 100% chi phí vận chuyển 2 chiều để đổi mới hoặc bảo hành sản phẩm.",
    },
    {
      title: "Chi phí vận chuyển khi đổi size theo nhu cầu",
      detail:
        "Trường hợp khách hàng muốn đổi size/mẫu theo nhu cầu cá nhân, khách hàng thanh toán phí gửi hàng chiều về Studio; Humble Narcissist hỗ trợ phí vận chuyển tiêu chuẩn chiều gửi sản phẩm mới lại cho bạn.",
    },
    {
      title: "Lưu ý với sản phẩm ưu đãi (Sale)",
      detail:
        "Các sản phẩm nằm trong chương trình giảm giá / thanh lý (Archive Sale) không áp dụng đổi trả, ngoại trừ trường hợp phát sinh lỗi từ phía nhà sản xuất.",
    },
  ],
  generalCare: [
    "Ưu tiên giặt tay nhẹ nhàng hoặc giặt máy ở chế độ nhẹ (Delicate) với nước lạnh dưới 30°C và sử dụng túi giặt.",
    "Lộn mặt trái sản phẩm trước khi giặt và phơi để bảo vệ bề mặt sợi dệt, hình in lụa và các chi tiết thêu/đính.",
    "Không sử dụng thuốc tẩy mạnh (bleach), không ngâm lâu cùng trang phục khác màu và hạn chế sấy nhiệt cao.",
    "Đối với sản phẩm có dây rút xâu hạt thủ công, nên buộc gọn đầu dây và cho vào túi giặt riêng để bảo vệ hạt đá tự nhiên.",
    "Phơi nơi thoáng gió, tránh ánh nắng gắt trực tiếp; ủi hơi nước ở nhiệt độ thấp (dưới 110°C) và không ủi trực tiếp lên bề mặt hình in.",
  ],
  measurementGuide: [
    "Chiều dài áo (Length): Đo từ điểm cao nhất của chân cổ vai xuống lai áo dưới cùng.",
    "Ngang ngực (Chest / Width): Đo phẳng ngang thân áo tại vị trí dưới nách 2cm (nhân đôi để ra chu vi vòng ngực).",
    "Vòng eo quần (Waist): Đo ngang lưng quần ở trạng thái tự nhiên và khi kéo giãn thun nhẹ.",
    "Chiều dài quần (Outseam): Đo dọc sườn ngoài từ đỉnh cạp lưng xuống gấu quần.",
    "Sai số thủ công cho phép ±1 – 1.5cm tùy chất liệu co giãn. Nếu phân vân giữa 2 size, hãy nhắn tin trực tiếp qua Instagram hoặc Facebook kèm chiều cao/cân nặng để đội ngũ tư vấn chuẩn xác nhất.",
  ],
} as const;
