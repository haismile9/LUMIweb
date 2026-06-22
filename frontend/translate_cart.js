const fs = require('fs');

const file1 = 'd:/Workspace/PROJECT/LUMIweb/frontend/components/cart/add-to-cart.tsx';
let content1 = fs.readFileSync(file1, 'utf8');
content1 = content1.replace(/'Out Of Stock'/g, "'Hết hàng'");
content1 = content1.replace(/'Select one'/g, "'Chọn phân loại'");
content1 = content1.replace(/'Add to cart'/g, "'Thêm vào giỏ'");
fs.writeFileSync(file1, content1, 'utf8');

console.log("add-to-cart.tsx updated");

const file2 = 'd:/Workspace/PROJECT/LUMIweb/frontend/components/cart/modal.tsx';
if (fs.existsSync(file2)) {
    let content2 = fs.readFileSync(file2, 'utf8');
    content2 = content2.replace(/>Your cart</g, ">Giỏ hàng của bạn<");
    content2 = content2.replace(/>Checkout</g, ">Thanh toán<");
    content2 = content2.replace(/>Subtotal</g, ">Tạm tính<");
    content2 = content2.replace(/>Taxes calculated at checkout</g, ">Thuế và phí ship tính khi thanh toán<");
    content2 = content2.replace(/>Your cart is empty.</g, ">Giỏ hàng trống.<");
    content2 = content2.replace(/>Total</g, ">Tổng cộng<");
    content2 = content2.replace(/>Proceed to Checkout</g, ">Tiến hành thanh toán<");
    fs.writeFileSync(file2, content2, 'utf8');
    console.log("modal.tsx updated");
}

const file3 = 'd:/Workspace/PROJECT/LUMIweb/frontend/components/cart/open-cart.tsx';
if (fs.existsSync(file3)) {
    let content3 = fs.readFileSync(file3, 'utf8');
    content3 = content3.replace(/aria-label="Open cart"/g, "aria-label=\"Mở giỏ hàng\"");
    fs.writeFileSync(file3, content3, 'utf8');
    console.log("open-cart.tsx updated");
}
