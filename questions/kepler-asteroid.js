export default {
  folder: "กลศาสตร์ท้องฟ้า",
  title: "คาบของดาวเคราะห์น้อย",
  question: "ดาวเคราะห์น้อยโคจรรอบดวงอาทิตย์ มีกึ่งแกนเอก 4 AU จงหาคาบ",
  steps: [
    { text: "ใช้กฎข้อที่ 3 ของเคปเลอร์", math: "T^2 = a^3",           scene: "orbit" },
    { text: "แทนค่า a = 4",            math: "T^2 = 4^3 = 64",      scene: "showAxis",   params: { a: 4 } },
    { text: "ถอดราก",                  math: "T = 8\\ \\text{ปี}",  scene: "fullPeriod", params: { T: 8 } }
  ]
}
