// 格式化时间
var formatDate = (date) => {
  var year = date.getFullYear();
  var month = (date.getMonth() + 1).toString().padStart(2, "0"); // 补零
  var day = date.getDate().toString().padStart(2, "0"); // 补零

  var hours = date.getHours().toString().padStart(2, "0"); // 补零
  var minutes = date.getMinutes().toString().padStart(2, "0"); // 补零
  var seconds = date.getSeconds().toString().padStart(2, "0"); // 补零

  var formattedDate = `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;

  return formattedDate;
};

// 生成随机颜色
function generateRandomColorRGB() {
  var r = Math.floor(Math.random() * 256);
  var g = Math.floor(Math.random() * 256);
  var b = Math.floor(Math.random() * 256);

  var color = 'rgb(' + r + ', ' + g + ', ' + b + ')';

  return color;
}
