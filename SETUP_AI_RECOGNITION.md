# 🤖 AI车牌识别设置指南

## 为什么使用AI识别？

Tesseract OCR无法识别特殊字体的车牌，但**专业AI车牌识别引擎**可以识别：
- ✅ 任何字体的车牌
- ✅ 马来西亚所有车牌格式
- ✅ 95%+ 识别率
- ✅ 支持反光、倾斜、模糊的车牌

---

## 📋 设置步骤（5分钟）

### 步骤1：注册免费API账号

1. 访问：https://platerecognizer.com
2. 点击 **"Sign Up"** 注册账号
3. 选择 **Free Plan**（每月2500次免费识别）
4. 验证邮箱

### 步骤2：获取API Token

1. 登录后进入 Dashboard
2. 找到 **"API Token"** 部分
3. 复制你的Token（类似：`a1b2c3d4e5f6g7h8i9j0`）

### 步骤3：配置系统

1. 打开 `script.js` 文件
2. 找到第14行：
```javascript
const PLATE_RECOGNIZER_TOKEN = 'YOUR_API_TOKEN';
```

3. 替换为你的Token：
```javascript
const PLATE_RECOGNIZER_TOKEN = 'a1b2c3d4e5f6g7h8i9j0'; // 粘贴你的真实Token
```

4. 保存文件

### 步骤4：测试

1. 刷新网页
2. 点击 **"Start AI Scan"**
3. 将车牌对准摄像头
4. 查看控制台：
   - `Sending image to PlateRecognizer API...`
   - `✅ AI detected plate: PPU5500 (confidence: 98.5%)`

---

## 🎯 使用说明

### 正常使用流程：

1. 点击 **"Start AI Scan"** 
2. 将车牌对准摄像头（距离15-30cm）
3. 系统每5秒自动识别一次
4. 识别成功后自动显示车主信息

### 控制台输出示例：

```
🤖 Using AI-based plate recognition...
Sending image to PlateRecognizer API...
PlateRecognizer API result: {...}
✅ AI detected plate: PPU5500 (confidence: 98.5%)
Exact match not found, trying fuzzy matching...
Best fuzzy match: PPU5500 → PPU 5500 (95% similar)
✅ Owner found!
```

---

## 💰 免费额度

**Free Plan:**
- ✅ 2500次识别/月
- ✅ 无需信用卡
- ✅ 支持所有功能

**计算：**
- 每天识别80辆车 = 完全免费
- 超过额度后可升级到付费版（$39/月 10,000次）

---

## ⚠️ 故障排除

### 问题1：显示 "API error: 401"
**原因：** Token无效或未设置
**解决：** 检查Token是否正确复制，确保没有多余空格

### 问题2：显示 "API error: 403"
**原因：** 超过免费额度
**解决：** 
- 等待下个月重置
- 或升级到付费版

### 问题3：No plate detected
**原因：** 图像质量差或车牌不在画面中
**解决：**
- 将车牌移近摄像头
- 确保光线充足
- 车牌正对摄像头

---

## 🔄 备用方案

如果不想使用API，还有两个选择：

### 方案1：Quick Manual Input
点击 **"Quick Input"** 按钮手动输入车牌号

### 方案2：二维码标签
1. 打开 `qrcode-generator.html`
2. 生成车牌二维码
3. 打印贴在车牌旁
4. 扫描二维码（100%准确）

---

## 📞 技术支持

- PlateRecognizer文档：https://docs.platerecognizer.com
- API状态：https://status.platerecognizer.com

---

## ✅ 优势对比

| 特性 | Tesseract OCR | AI识别 | 二维码 |
|------|---------------|--------|--------|
| 特殊字体 | ❌ | ✅ | ✅ |
| 识别率 | <20% | 95%+ | 100% |
| 速度 | 5秒 | 2秒 | <1秒 |
| 成本 | 免费 | 免费(有限) | 免费 |
| 离线工作 | ✅ | ❌ | ✅ |

**推荐组合：**
- 主要使用：AI识别（日常使用）
- 备用方案：Quick Input（手动输入）
- 长期方案：二维码标签（最可靠）

