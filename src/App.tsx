import { useState, useRef } from 'react'
import './App.css'

function App() {
  const [originalImage, setOriginalImage] = useState<string | null>(null)
  const [processedImage, setProcessedImage] = useState<string | null>(null)
  // 试卷场景默认使用更低的阈值，因为文字是黑色，需要更严格地保留黑色
  const [threshold, setThreshold] = useState<number>(100)
  const [processing, setProcessing] = useState<boolean>(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 处理文件选择
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // 检查文件类型
    if (!file.type.match(/^image\/(jpeg|jpg|png)$/i)) {
      alert('请选择JPG或PNG格式的图片')
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const imageUrl = e.target?.result as string
      setOriginalImage(imageUrl)
      setProcessedImage(null)
    }
    reader.readAsDataURL(file)
  }

  // 二值化处理
  const processImage = () => {
    if (!originalImage) return

    setProcessing(true)
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        setProcessing(false)
        return
      }

      canvas.width = img.width
      canvas.height = img.height

      // 绘制原图
      ctx.drawImage(img, 0, 0)

      // 获取图像数据
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data

      // 二值化处理
      // 对于试卷场景，使用更严格的阈值
      // 将RGB转换为灰度，然后根据阈值转换为纯黑(0)或纯白(255)
      for (let i = 0; i < data.length; i += 4) {
        // 计算灰度值（使用加权平均，这是人眼感知的灰度公式）
        const gray = Math.round(
          0.299 * data[i] +      // R
          0.587 * data[i + 1] +  // G
          0.114 * data[i + 2]    // B
        )

        // 根据阈值决定是黑色还是白色
        // 对于试卷，文字是黑色，背景是白色
        // 如果灰度值小于阈值，设为纯黑色(0)，否则设为纯白色(255)
        // 这样可以确保打印时只有纯黑和纯白，没有灰色过渡
        const value = gray < threshold ? 0 : 255

        data[i] = value     // R
        data[i + 1] = value // G
        data[i + 2] = value // B
        // data[i + 3] 保持 alpha 通道不变
      }

      // 将处理后的数据写回canvas
      ctx.putImageData(imageData, 0, 0)

      // 转换为图片URL
      const processedUrl = canvas.toDataURL('image/png')
      setProcessedImage(processedUrl)
      setProcessing(false)
    }

    img.onerror = () => {
      alert('图片加载失败，请重试')
      setProcessing(false)
    }

    img.src = originalImage
  }

  // 下载处理后的图片
  const downloadImage = () => {
    if (!processedImage) return

    const link = document.createElement('a')
    link.download = 'binary-image.png'
    link.href = processedImage
    link.click()
  }

  // 重置
  const handleReset = () => {
    setOriginalImage(null)
    setProcessedImage(null)
    setThreshold(100)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="app">
      <div className="container">
        <h1>图片二值化工具</h1>
        <p className="subtitle">专为试卷处理优化 | 支持 JPG/PNG 格式</p>

        <div className="upload-section">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            onChange={handleFileSelect}
            className="file-input"
            id="file-input"
          />
          <label htmlFor="file-input" className="upload-button">
            选择图片
          </label>
          {originalImage && (
            <button onClick={handleReset} className="reset-button">
              重置
            </button>
          )}
        </div>

        {originalImage && (
          <div className="control-section">
            <div className="threshold-control">
              <label htmlFor="threshold">
                阈值调整: <span className="threshold-value">{threshold}</span>
                <span className="threshold-hint">（值越小，保留的黑色越多）</span>
              </label>
              <input
                id="threshold"
                type="range"
                min="0"
                max="255"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="threshold-slider"
              />
            </div>
            <button
              onClick={processImage}
              disabled={processing}
              className="process-button"
            >
              {processing ? '处理中...' : '开始二值化'}
            </button>
          </div>
        )}

        <div className="image-container">
          {originalImage && (
            <div className="image-box">
              <h3>原图</h3>
              <img src={originalImage} alt="原始图片" className="preview-image" />
            </div>
          )}

          {processedImage && (
            <div className="image-box">
              <h3>二值化结果</h3>
              <img src={processedImage} alt="处理后的图片" className="preview-image" />
              <button onClick={downloadImage} className="download-button">
                下载图片
              </button>
            </div>
          )}
        </div>

        {!originalImage && (
          <div className="tips">
            <h3>使用说明</h3>
            <ul>
              <li>支持 JPG 和 PNG 格式的图片</li>
              <li>专为试卷处理优化，阈值设置更严格</li>
              <li>可以通过滑块调整阈值，找到最佳效果</li>
              <li>处理后的图片只有黑白两种颜色</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
