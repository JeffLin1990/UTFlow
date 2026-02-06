# 时光里的你 - 微信小程序

用拼图传递祝福的微信小程序。

## 项目结构

```
miniprogram/
├── app.js                    # 小程序入口文件
├── app.json                  # 小程序配置文件
├── app.wxss                  # 全局样式
├── project.config.json       # 项目配置
├── sitemap.json              # 站点地图
│
├── pages/                    # 页面目录
│   ├── upload/               # 照片上传页
│   ├── blessing/             # 祝福语编辑页
│   ├── puzzle/               # 拼图游戏页
│   ├── poster/               # 海报页（含相框选择）
│   └── expired/              # 链接过期页
│
├── utils/                    # 工具函数
│   ├── imageUtil.js          # 图片处理工具
│   ├── puzzleUtil.js         # 拼图算法工具
│   └── util.js               # 通用工具
│
└── cloudfunctions/           # 云函数目录
    ├── login/                # 用户登录
    └── cleanExpiredPuzzles/  # 定时清理过期数据
```

## 开发环境配置

### 1. 注册小程序
- 前往 [微信公众平台](https://mp.weixin.qq.com/) 注册小程序账号
- 获取小程序 AppID

### 2. 开通云开发
- 在微信开发者工具中开通云开发
- 创建云开发环境，获取环境ID

### 3. 配置项目
1. 修改 `project.config.json` 中的 `appid` 为你的小程序 AppID
2. 修改 `app.js` 中的云开发环境ID：
   ```javascript
   wx.cloud.init({
     env: 'your-env-id', // 替换为你的云开发环境ID
   });
   ```

### 4. 创建数据库集合
在云开发控制台创建以下集合：

#### puzzles 集合
存储拼图记录，字段：
- `puzzleId`: String - 拼图唯一标识
- `creatorOpenId`: String - 创建者OpenID
- `imageFileId`: String - 云存储图片文件ID
- `imageWidth`: Number - 图片宽度
- `imageHeight`: Number - 图片高度
- `difficulty`: String - 难度等级
- `blessing`: String - 祝福语
- `createdAt`: Date - 创建时间
- `expireAt`: Date - 过期时间
- `status`: String - 状态

#### users 集合（可选）
存储用户信息

### 5. 部署云函数
在微信开发者工具中，右键点击云函数目录，选择"上传并部署"

### 6. 配置定时触发器
为 `cleanExpiredPuzzles` 云函数配置定时触发器（每天凌晨2点执行）

## 功能说明

### 用户A（发送者）流程
1. 上传照片（最大30MB，自动压缩至2MB）
2. 选择拼图难度（3x3/5x5/6x6/9x9/12x12）
3. 编辑祝福语
4. 生成分享链接并转发给好友

### 用户B（接收者）流程
1. 通过链接进入小程序
2. 完成拼图游戏
3. 查看祝福语
4. 选择相框
5. 保存海报到相册

## 技术栈

- 微信小程序原生框架
- 微信云开发（云存储 + 云数据库 + 云函数）
- Canvas 2D API（海报生成）

## 注意事项

1. 分享链接有效期为7天
2. 图片上传前会自动压缩至2MB以内
3. 过期数据会每天凌晨自动清理

## 版本记录

- v1.0.0 (2026-01-25) - 初始版本
