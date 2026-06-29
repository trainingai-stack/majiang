import prisma from './db'
import bcrypt from 'bcryptjs'

async function main() {
  console.log('开始创建测试数据...')

  const passwordHash = await bcrypt.hash('123456', 10)

  const usersData = [
    { phone: '13800138001', nickname: '麻友小明', gender: 'MALE', age: 28, region: '北京市朝阳区', bio: '热爱麻将，周末约局', gamePreference: 'SICHUAN', skillLevel: 'INTERMEDIATE', creditScore: 120, totalGames: 15, winCount: 8, totalScore: 450 },
    { phone: '13800138002', nickname: '雀神小红', gender: 'FEMALE', age: 25, region: '北京市海淀区', bio: '四川麻将爱好者', gamePreference: 'SICHUAN', skillLevel: 'EXPERT', creditScore: 145, totalGames: 50, winCount: 35, totalScore: 1800 },
    { phone: '13800138003', nickname: '牌友老王', gender: 'MALE', age: 35, region: '北京市西城区', bio: '国标麻将玩家', gamePreference: 'GUOBIAO', skillLevel: 'ADVANCED', creditScore: 110, totalGames: 30, winCount: 12, totalScore: 680 },
    { phone: '13800138004', nickname: '新手小李', gender: 'FEMALE', age: 22, region: '北京市东城区', bio: '刚学麻将，求带', gamePreference: 'GUANGDONG', skillLevel: 'BEGINNER', creditScore: 100, totalGames: 3, winCount: 0, totalScore: 50 },
    { phone: '13800138005', nickname: '麻将达人张三', gender: 'MALE', age: 32, region: '北京市朝阳区', bio: '每天都要打麻将', gamePreference: 'SICHUAN', skillLevel: 'EXPERT', creditScore: 138, totalGames: 80, winCount: 52, totalScore: 2500 },
    { phone: '13800138006', nickname: '快乐玩家小美', gender: 'FEMALE', age: 26, region: '北京市海淀区', bio: '喜欢交朋友', gamePreference: 'SHANGHAI', skillLevel: 'INTERMEDIATE', creditScore: 115, totalGames: 20, winCount: 10, totalScore: 520 },
    { phone: '13800138007', nickname: '麻将新手阿强', gender: 'MALE', age: 24, region: '北京市丰台区', bio: '正在学习中', gamePreference: 'BEIJING', skillLevel: 'BEGINNER', creditScore: 100, totalGames: 5, winCount: 1, totalScore: 80 },
    { phone: '13800138008', nickname: '资深玩家老李', gender: 'MALE', age: 45, region: '北京市东城区', bio: '打了20年麻将', gamePreference: 'WUHAN', skillLevel: 'EXPERT', creditScore: 150, totalGames: 200, winCount: 130, totalScore: 8000 },
    { phone: '13800138009', nickname: '休闲玩家小芳', gender: 'FEMALE', age: 29, region: '北京市西城区', bio: '周末约局', gamePreference: 'CHANGSHA', skillLevel: 'INTERMEDIATE', creditScore: 108, totalGames: 12, winCount: 5, totalScore: 320 },
    { phone: '13800138010', nickname: '麻将爱好者大伟', gender: 'MALE', age: 38, region: '北京市朝阳区', bio: '寻找志同道合的牌友', gamePreference: 'SICHUAN', skillLevel: 'ADVANCED', creditScore: 125, totalGames: 45, winCount: 22, totalScore: 1100 },
    { phone: '13800138011', nickname: '麻将小能手', gender: 'FEMALE', age: 23, region: '北京市海淀区', bio: '新手求带', gamePreference: 'GUANGDONG', skillLevel: 'BEGINNER', creditScore: 100, totalGames: 2, winCount: 0, totalScore: 30 },
    { phone: '13800138012', nickname: '牌桌高手', gender: 'MALE', age: 40, region: '北京市丰台区', bio: '专业麻将玩家', gamePreference: 'SICHUAN', skillLevel: 'EXPERT', creditScore: 142, totalGames: 100, winCount: 65, totalScore: 3200 },
    { phone: '13800138013', nickname: '快乐麻友', gender: 'FEMALE', age: 27, region: '北京市东城区', bio: '开心最重要', gamePreference: 'SHANGHAI', skillLevel: 'INTERMEDIATE', creditScore: 112, totalGames: 18, winCount: 8, totalScore: 450 },
    { phone: '13800138014', nickname: '麻将新星', gender: 'MALE', age: 21, region: '北京市西城区', bio: '年轻有活力', gamePreference: 'BEIJING', skillLevel: 'BEGINNER', creditScore: 102, totalGames: 8, winCount: 2, totalScore: 120 },
    { phone: '13800138015', nickname: '牌艺达人', gender: 'FEMALE', age: 33, region: '北京市朝阳区', bio: '享受麻将乐趣', gamePreference: 'WUHAN', skillLevel: 'ADVANCED', creditScore: 130, totalGames: 60, winCount: 35, totalScore: 1800 },
  ]

  const users = await Promise.all(
    usersData.map((u, index) =>
      prisma.user.upsert({
        where: { phone: u.phone },
        update: {},
        create: {
          ...u,
          password: passwordHash,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=user${index + 1}`
        }
      })
    )
  )

  console.log(`创建了 ${users.length} 个 C 端用户`)

  const blankUsersData = [
    { phone: '13800138998' },
    { phone: '13800138999' }
  ]

  const blankUsers = await Promise.all(
    blankUsersData.map((u) =>
      prisma.user.upsert({
        where: { phone: u.phone },
        update: {
          password: passwordHash,
          nickname: null,
          avatar: null,
          gender: null,
          age: null,
          region: null,
          bio: null,
          realName: null,
          idCard: null,
          isVerified: false,
          isAvatarVerified: false,
          role: 'USER',
          creditScore: 100,
          gamePreference: null,
          skillLevel: 'BEGINNER',
          personalityTags: null,
          playStyleTags: null,
          activeTimeTags: null,
          preferredGameTypes: null,
          lifestyleTags: null,
          totalGames: 0,
          winCount: 0,
          totalScore: 0,
          openid: null,
          unionid: null,
          platform: null
        },
        create: {
          phone: u.phone,
          password: passwordHash
        }
      })
    )
  )

  console.log(`创建了 ${blankUsers.length} 个白号测试账号`)

  const merchantPhotoUrls = [
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/c8d1c5a7a9fe54d02789afc9ffd3e62869c08df4_20260204.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/db20bb91317911e93bb79eab5d26bb9f2f696016_.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/bf08e1d2c281f031bcc5bc171f0adaf265321b7asigma-1.jpg',
    'https://ascii.jp/img/2024/12/18/4135618/xl/e203aa28c18af271.jpg',
    'https://ascii.jp/img/2024/12/18/4135620/xl/cc3c98de21ed9734.jpg',
    'https://ascii.jp/img/2024/12/18/4135615/xl/0f7a364532ad90c5.jpg'
  ]

  const roomPhotoUrls = [
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/e75fd662ba803eff3edc5af8ab0fd4c482a2d4da_.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/b12d69bb94974f4158b0a0d1762f31ad5d2d70fd_.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/0241556070f958ae16f36badeb986bf0ebb32748_20210201.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/202ed0b1824a76677a9e439890f2ddba3ca2bb56_.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/275fa8f53a909ea39b651bead572b771a6a92bc2a9f4bf8071083b2eed5eed7c87e9e4330045c6eb1.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/d2352569f03ca103d798284ab49930578813a81c698668ddf2a533cf139623aacf75494612f98ff62.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/e1989bc7e85268b9ea3e14e49324748eca9339bechi-1.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/86f3c14a3ccb9887a8812aa1e26dc53b8f1f34edchi-2.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/e06d9683c3d468d75d67dc9adcfe14dcff467643_.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/62c4bfdb8acc71bed94cbd50442d8a2f362e4107_.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/b95aa2c6ff29a97ce05af6e7040c65fbb0fffc47S_47308851.jpg',
    'https://s3-ap-northeast-1.amazonaws.com/marchao.dev/7c21646b925dc3a53fa576b2e8d1972fe0188c0c_.jpg',
    'https://ascii.jp/img/2024/12/18/4135617/xl/21584abf8c0ac39b.jpg',
    'https://ascii.jp/img/2024/12/18/4135623/xl/38597a260b4809b5.jpg',
    'https://ascii.jp/img/2024/12/18/4135621/xl/bb809f684807eec6.jpg',
    'https://ascii.jp/img/2024/12/18/4135622/xl/09092d155f67be5b.jpg',
    'https://ascii.jp/img/2024/12/18/4135616/xl/af6699d0cce3df3e.jpg',
    'https://ascii.jp/img/2024/12/18/4135619/xl/3bd70928ceee5946.jpg'
  ]

  const merchantsData = [
    { userPhone: '13900139001', nickname: '欢乐棋牌室', name: '欢乐棋牌室（朝阳店）', address: '北京市朝阳区建国路88号', latitude: 39.9087, longitude: 116.4716, contactPhone: '010-88888888', businessHours: '09:00-24:00', rating: 4.8, reviewCount: 56, description: '环境优雅，设施齐全，提供茶水小吃，是您休闲娱乐的好去处' },
    { userPhone: '13900139002', nickname: '雀友棋牌室', name: '雀友棋牌室（海淀店）', address: '北京市海淀区中关村大街66号', latitude: 39.9841, longitude: 116.3074, contactPhone: '010-66666666', businessHours: '10:00-02:00', rating: 4.5, reviewCount: 32, description: '专业麻将馆，全自动麻将机，环境舒适' },
    { userPhone: '13900139003', nickname: '聚贤茶楼', name: '聚贤茶楼（西城店）', address: '北京市西城区金融街18号', latitude: 39.9139, longitude: 116.3664, contactPhone: '010-55555555', businessHours: '08:00-23:00', rating: 4.6, reviewCount: 28, description: '茶楼式棋牌室，品茶打牌两不误' },
    { userPhone: '13900139004', nickname: '天悦棋牌', name: '天悦棋牌（东城店）', address: '北京市东城区东直门外大街48号', latitude: 39.9442, longitude: 116.4339, contactPhone: '010-77777777', businessHours: '10:00-22:00', rating: 4.7, reviewCount: 45, description: '高端棋牌会所，服务一流' },
    { userPhone: '13900139005', nickname: '休闲驿站', name: '休闲驿站棋牌室（丰台店）', address: '北京市丰台区丰台路108号', latitude: 39.8587, longitude: 116.2863, contactPhone: '010-99999999', businessHours: '全天营业', rating: 4.3, reviewCount: 22, description: '价格实惠，环境干净' },
    { userPhone: '13900139006', nickname: '金牌棋牌', name: '金牌棋牌会所（朝阳店）', address: '北京市朝阳区三里屯路19号', latitude: 39.9324, longitude: 116.4535, contactPhone: '010-11111111', businessHours: '11:00-03:00', rating: 4.9, reviewCount: 78, description: '顶级设施，VIP服务' },
  ]

  const merchantUsers = await Promise.all(
    merchantsData.map((m, index) =>
      prisma.user.upsert({
        where: { phone: m.userPhone },
        update: {
          avatar: merchantPhotoUrls[index % merchantPhotoUrls.length]
        },
        create: {
          phone: m.userPhone,
          password: passwordHash,
          nickname: m.nickname,
          avatar: merchantPhotoUrls[index % merchantPhotoUrls.length],
          role: 'MERCHANT',
          creditScore: 100
        }
      })
    )
  )

  const merchants = await Promise.all(
    merchantsData.map((m, index) =>
      prisma.merchant.upsert({
        where: { userId: merchantUsers[index].id },
        update: {
          logo: merchantPhotoUrls[index % merchantPhotoUrls.length],
          images: [
            merchantPhotoUrls[index % merchantPhotoUrls.length],
            roomPhotoUrls[(index * 3) % roomPhotoUrls.length],
            roomPhotoUrls[(index * 3 + 1) % roomPhotoUrls.length]
          ].join(',')
        },
        create: {
          userId: merchantUsers[index].id,
          name: m.name,
          logo: merchantPhotoUrls[index % merchantPhotoUrls.length],
          images: [
            merchantPhotoUrls[index % merchantPhotoUrls.length],
            roomPhotoUrls[(index * 3) % roomPhotoUrls.length],
            roomPhotoUrls[(index * 3 + 1) % roomPhotoUrls.length]
          ].join(','),
          description: m.description,
          address: m.address,
          latitude: m.latitude,
          longitude: m.longitude,
          phone: m.contactPhone,
          businessHours: m.businessHours,
          status: 'APPROVED',
          rating: m.rating,
          reviewCount: m.reviewCount
        }
      })
    )
  )

  console.log(`创建了 ${merchants.length} 个商家账号`)

  const roomsData = [
    { merchantIndex: 0, name: '豪华包间1号', capacity: 4, facilities: 'air_conditioner,toilet,wifi,tea', hourlyPrice: 50, sessionPrice: 200, status: 'AVAILABLE' },
    { merchantIndex: 0, name: '豪华包间2号', capacity: 4, facilities: 'air_conditioner,toilet,wifi,tea', hourlyPrice: 50, sessionPrice: 200, status: 'AVAILABLE' },
    { merchantIndex: 0, name: 'VIP包间', capacity: 6, facilities: 'air_conditioner,toilet,wifi,tea,bed,tv', hourlyPrice: 100, sessionPrice: 400, status: 'AVAILABLE' },
    { merchantIndex: 0, name: '标准间1号', capacity: 4, facilities: 'air_conditioner,wifi,tea', hourlyPrice: 35, sessionPrice: 140, status: 'IN_USE' },
    { merchantIndex: 0, name: '标准间2号', capacity: 4, facilities: 'air_conditioner,wifi,tea', hourlyPrice: 35, sessionPrice: 140, status: 'AVAILABLE' },
    { merchantIndex: 1, name: '精品包间A', capacity: 4, facilities: 'air_conditioner,toilet,wifi,auto_mahjong', hourlyPrice: 60, sessionPrice: 240, status: 'AVAILABLE' },
    { merchantIndex: 1, name: '精品包间B', capacity: 4, facilities: 'air_conditioner,toilet,wifi,auto_mahjong', hourlyPrice: 60, sessionPrice: 240, status: 'IN_USE' },
    { merchantIndex: 1, name: '商务包间', capacity: 8, facilities: 'air_conditioner,toilet,wifi,tea,computer,tv', hourlyPrice: 150, sessionPrice: 600, status: 'AVAILABLE' },
    { merchantIndex: 2, name: '茶室1号', capacity: 4, facilities: 'air_conditioner,wifi,tea,parking', hourlyPrice: 40, sessionPrice: 160, status: 'AVAILABLE' },
    { merchantIndex: 2, name: '茶室2号', capacity: 4, facilities: 'air_conditioner,wifi,tea,parking', hourlyPrice: 40, sessionPrice: 160, status: 'AVAILABLE' },
    { merchantIndex: 2, name: '雅间', capacity: 6, facilities: 'air_conditioner,toilet,wifi,tea,snack', hourlyPrice: 80, sessionPrice: 320, status: 'MAINTENANCE' },
    { merchantIndex: 3, name: '贵宾厅1', capacity: 4, facilities: 'air_conditioner,toilet,wifi,tea,auto_mahjong,bed', hourlyPrice: 120, sessionPrice: 480, status: 'AVAILABLE' },
    { merchantIndex: 3, name: '贵宾厅2', capacity: 4, facilities: 'air_conditioner,toilet,wifi,tea,auto_mahjong,bed', hourlyPrice: 120, sessionPrice: 480, status: 'IN_USE' },
    { merchantIndex: 3, name: '总统套房', capacity: 8, facilities: 'air_conditioner,toilet,wifi,tea,auto_mahjong,bed,computer,tv,snack,parking', hourlyPrice: 300, sessionPrice: 1200, status: 'AVAILABLE' },
    { merchantIndex: 4, name: '普通间1', capacity: 4, facilities: 'air_conditioner,wifi', hourlyPrice: 25, sessionPrice: 100, status: 'AVAILABLE' },
    { merchantIndex: 4, name: '普通间2', capacity: 4, facilities: 'air_conditioner,wifi', hourlyPrice: 25, sessionPrice: 100, status: 'AVAILABLE' },
    { merchantIndex: 4, name: '普通间3', capacity: 4, facilities: 'air_conditioner,wifi', hourlyPrice: 25, sessionPrice: 100, status: 'IN_USE' },
    { merchantIndex: 5, name: '金座包间', capacity: 4, facilities: 'air_conditioner,toilet,wifi,tea,auto_mahjong,snack', hourlyPrice: 150, sessionPrice: 600, status: 'AVAILABLE' },
    { merchantIndex: 5, name: '银座包间', capacity: 4, facilities: 'air_conditioner,toilet,wifi,tea,auto_mahjong', hourlyPrice: 100, sessionPrice: 400, status: 'AVAILABLE' },
    { merchantIndex: 5, name: '钻石厅', capacity: 10, facilities: 'air_conditioner,toilet,wifi,tea,auto_mahjong,bed,computer,tv,snack,parking', hourlyPrice: 500, sessionPrice: 2000, status: 'AVAILABLE' },
  ]

  const rooms = await Promise.all(
    roomsData.map(async (r, index) => {
      const data = {
        merchantId: merchants[r.merchantIndex].id,
        name: r.name,
        capacity: r.capacity,
        facilities: r.facilities,
        hourlyPrice: r.hourlyPrice,
        sessionPrice: r.sessionPrice,
        status: r.status as any,
        description: `${r.name}，环境舒适，设施齐全`,
        images: [
          roomPhotoUrls[index % roomPhotoUrls.length],
          roomPhotoUrls[(index + 7) % roomPhotoUrls.length]
        ].join(',')
      }
      const existingRoom = await prisma.room.findFirst({
        where: { merchantId: data.merchantId, name: data.name }
      })

      return existingRoom
        ? prisma.room.update({ where: { id: existingRoom.id }, data })
        : prisma.room.create({ data })
    })
  )

  console.log(`创建了 ${rooms.length} 个房间`)

  const gamesData = [
    { creatorIndex: 0, title: '周末欢乐局', gameType: 'SICHUAN', maxPlayers: 4, currentPlayers: 2, location: '欢乐棋牌室（朝阳店）', latitude: 39.9087, longitude: 116.4716, scheduledTime: Date.now() + 24 * 60 * 60 * 1000, duration: 4, deposit: 50, fee: 30, status: 'PENDING', participants: [{ userId: users[0].id, isCreator: true }, { userId: users[1].id }] },
    { creatorIndex: 1, title: '四川麻将高手局', gameType: 'SICHUAN', maxPlayers: 4, currentPlayers: 1, location: '北京市海淀区中关村大街', latitude: 39.9841, longitude: 116.3074, scheduledTime: Date.now() + 2 * 24 * 60 * 60 * 1000, duration: 3, deposit: 100, fee: 50, status: 'PENDING', participants: [{ userId: users[1].id, isCreator: true }] },
    { creatorIndex: 2, title: '国标麻将交流局', gameType: 'GUOBIAO', maxPlayers: 4, currentPlayers: 3, location: '北京市西城区金融街', latitude: 39.9139, longitude: 116.3664, scheduledTime: Date.now() + 3 * 24 * 60 * 60 * 1000, duration: 4, deposit: 80, fee: 40, status: 'PENDING', participants: [{ userId: users[2].id, isCreator: true }, { userId: users[0].id }, { userId: users[3].id }] },
    { creatorIndex: 4, title: '今晚开战！', gameType: 'SICHUAN', maxPlayers: 4, currentPlayers: 4, location: '欢乐棋牌室（朝阳店）', latitude: 39.9087, longitude: 116.4716, scheduledTime: Date.now() + 2 * 60 * 60 * 1000, duration: 4, deposit: 50, fee: 30, status: 'ONGOING', participants: [{ userId: users[4].id, isCreator: true }, { userId: users[5].id }, { userId: users[6].id }, { userId: users[7].id }] },
    { creatorIndex: 5, title: '上海麻将局', gameType: 'SHANGHAI', maxPlayers: 4, currentPlayers: 2, location: '雀友棋牌室（海淀店）', latitude: 39.9841, longitude: 116.3074, scheduledTime: Date.now() + 5 * 24 * 60 * 60 * 1000, duration: 3, deposit: 60, fee: 35, status: 'PENDING', participants: [{ userId: users[5].id, isCreator: true }, { userId: users[8].id }] },
    { creatorIndex: 8, title: '长沙麻将约局', gameType: 'CHANGSHA', maxPlayers: 4, currentPlayers: 3, location: '聚贤茶楼（西城店）', latitude: 39.9139, longitude: 116.3664, scheduledTime: Date.now() + 6 * 60 * 60 * 1000, duration: 4, deposit: 40, fee: 25, status: 'PENDING', participants: [{ userId: users[8].id, isCreator: true }, { userId: users[9].id }, { userId: users[10].id }] },
    { creatorIndex: 10, title: '广东麻将新手局', gameType: 'GUANGDONG', maxPlayers: 4, currentPlayers: 2, location: '天悦棋牌（东城店）', latitude: 39.9442, longitude: 116.4339, scheduledTime: Date.now() + 4 * 24 * 60 * 60 * 1000, duration: 3, deposit: 30, fee: 20, status: 'PENDING', participants: [{ userId: users[10].id, isCreator: true }, { userId: users[3].id }] },
    { creatorIndex: 7, title: '武汉麻将老友局', gameType: 'WUHAN', maxPlayers: 4, currentPlayers: 4, location: '休闲驿站棋牌室（丰台店）', latitude: 39.8587, longitude: 116.2863, scheduledTime: Date.now() - 2 * 60 * 60 * 1000, duration: 4, deposit: 50, fee: 30, status: 'FINISHED', participants: [{ userId: users[7].id, isCreator: true }, { userId: users[8].id }, { userId: users[11].id }, { userId: users[12].id }] },
    { creatorIndex: 12, title: '北京麻将欢乐局', gameType: 'BEIJING', maxPlayers: 4, currentPlayers: 3, location: '金牌棋牌会所（朝阳店）', latitude: 39.9324, longitude: 116.4535, scheduledTime: Date.now() + 12 * 60 * 60 * 1000, duration: 3, deposit: 80, fee: 45, status: 'PENDING', participants: [{ userId: users[12].id, isCreator: true }, { userId: users[13].id }, { userId: users[14].id }] },
    { creatorIndex: 6, title: '北京麻将新手场', gameType: 'BEIJING', maxPlayers: 4, currentPlayers: 2, location: '休闲驿站棋牌室（丰台店）', latitude: 39.8587, longitude: 116.2863, scheduledTime: Date.now() + 7 * 24 * 60 * 60 * 1000, duration: 2, deposit: 20, fee: 15, status: 'PENDING', participants: [{ userId: users[6].id, isCreator: true }, { userId: users[13].id }] },
    { creatorIndex: 9, title: '四川麻将精英局', gameType: 'SICHUAN', maxPlayers: 4, currentPlayers: 4, location: '金牌棋牌会所（朝阳店）', latitude: 39.9324, longitude: 116.4535, scheduledTime: Date.now() + 1 * 60 * 60 * 1000, duration: 5, deposit: 150, fee: 80, status: 'ONGOING', participants: [{ userId: users[9].id, isCreator: true }, { userId: users[4].id }, { userId: users[11].id }, { userId: users[14].id }] },
    { creatorIndex: 14, title: '武汉麻将下午场', gameType: 'WUHAN', maxPlayers: 4, currentPlayers: 1, location: '聚贤茶楼（西城店）', latitude: 39.9139, longitude: 116.3664, scheduledTime: Date.now() + 8 * 24 * 60 * 60 * 1000, duration: 4, deposit: 60, fee: 35, status: 'PENDING', participants: [{ userId: users[14].id, isCreator: true }] },
    { creatorIndex: 3, title: '私密好友局', gameType: 'SICHUAN', maxPlayers: 4, currentPlayers: 3, location: '欢乐棋牌室（朝阳店）', latitude: 39.9087, longitude: 116.4716, scheduledTime: Date.now() + 10 * 24 * 60 * 60 * 1000, duration: 4, deposit: 50, fee: 30, isPrivate: true, status: 'PENDING', participants: [{ userId: users[3].id, isCreator: true }, { userId: users[0].id }, { userId: users[4].id }] },
    { creatorIndex: 11, title: '广东麻将下午茶', gameType: 'GUANGDONG', maxPlayers: 4, currentPlayers: 2, location: '天悦棋牌（东城店）', latitude: 39.9442, longitude: 116.4339, scheduledTime: Date.now() + 3 * 24 * 60 * 60 * 1000, duration: 3, deposit: 40, fee: 25, status: 'PENDING', participants: [{ userId: users[11].id, isCreator: true }, { userId: users[10].id }] },
    { creatorIndex: 13, title: '北京麻将周末场', gameType: 'BEIJING', maxPlayers: 4, currentPlayers: 4, location: '雀友棋牌室（海淀店）', latitude: 39.9841, longitude: 116.3074, scheduledTime: Date.now() - 24 * 60 * 60 * 1000, duration: 4, deposit: 60, fee: 35, status: 'FINISHED', participants: [{ userId: users[13].id, isCreator: true }, { userId: users[6].id }, { userId: users[9].id }, { userId: users[12].id }] },
  ]

  const games = await Promise.all(
    gamesData.map((g, index) =>
      prisma.game.create({
        data: {
          creatorId: users[g.creatorIndex].id,
          title: g.title,
          gameType: g.gameType as any,
          maxPlayers: g.maxPlayers,
          currentPlayers: g.currentPlayers,
          location: g.location,
          latitude: g.latitude,
          longitude: g.longitude,
          scheduledTime: new Date(g.scheduledTime),
          duration: g.duration,
          deposit: g.deposit,
          fee: g.fee,
          isPrivate: g.isPrivate || false,
          status: g.status as any,
          description: `${g.title}，欢迎加入！`,
          participants: {
            create: g.participants.map(p => ({
              userId: p.userId,
              isCreator: p.isCreator || false,
              isReady: p.isCreator || false
            }))
          }
        }
      })
    )
  )

  console.log(`创建了 ${games.length} 个组局`)

  const reviewsData = [
    { gameIndex: 7, reviewerIndex: 7, receiverIndex: 8, rating: 5, tags: '牌品好,守时,技术好', comment: '打牌很专业，非常愉快的对局！' },
    { gameIndex: 7, reviewerIndex: 7, receiverIndex: 11, rating: 5, tags: '牌品好,守时', comment: '人很好，下次再约！' },
    { gameIndex: 7, reviewerIndex: 7, receiverIndex: 12, rating: 4, tags: '守时', comment: '准时到达，不错' },
    { gameIndex: 7, reviewerIndex: 8, receiverIndex: 7, rating: 5, tags: '牌品好,技术好', comment: '组织得很好，场地也很棒' },
    { gameIndex: 7, reviewerIndex: 11, receiverIndex: 7, rating: 5, tags: '牌品好,守时,技术好', comment: '老友局，非常开心' },
    { gameIndex: 7, reviewerIndex: 12, receiverIndex: 7, rating: 4, tags: '牌品好', comment: '下次继续约' },
    { gameIndex: 14, reviewerIndex: 13, receiverIndex: 6, rating: 5, tags: '牌品好,守时', comment: '新朋友，打牌很愉快' },
    { gameIndex: 14, reviewerIndex: 13, receiverIndex: 9, rating: 5, tags: '技术好,守时', comment: '高手过招，学到了很多' },
    { gameIndex: 14, reviewerIndex: 13, receiverIndex: 12, rating: 4, tags: '牌品好', comment: '下次再战' },
    { gameIndex: 14, reviewerIndex: 6, receiverIndex: 13, rating: 5, tags: '牌品好,守时,技术好', comment: '组织者很用心' },
    { gameIndex: 14, reviewerIndex: 9, receiverIndex: 13, rating: 4, tags: '守时', comment: '愉快的周末' },
    { gameIndex: 14, reviewerIndex: 12, receiverIndex: 13, rating: 5, tags: '牌品好,技术好', comment: '期待下次' },
    { gameIndex: 3, reviewerIndex: 4, receiverIndex: 5, rating: 5, tags: '牌品好,守时,技术好', comment: '配合默契，赢得开心' },
    { gameIndex: 3, reviewerIndex: 4, receiverIndex: 6, rating: 4, tags: '守时', comment: '新手进步很快' },
    { gameIndex: 3, reviewerIndex: 4, receiverIndex: 7, rating: 5, tags: '技术好,牌品好', comment: '资深玩家，学到很多' },
    { gameIndex: 10, reviewerIndex: 9, receiverIndex: 4, rating: 5, tags: '技术好,牌品好', comment: '高手对决，精彩' },
    { gameIndex: 10, reviewerIndex: 9, receiverIndex: 11, rating: 4, tags: '守时,牌品好', comment: '牌友很靠谱' },
    { gameIndex: 10, reviewerIndex: 9, receiverIndex: 14, rating: 5, tags: '技术好', comment: '棋逢对手' },
    { gameIndex: 10, reviewerIndex: 4, receiverIndex: 9, rating: 5, tags: '牌品好,技术好,守时', comment: '精英局，非常过瘾' },
    { gameIndex: 10, reviewerIndex: 11, receiverIndex: 9, rating: 5, tags: '牌品好', comment: '组织得很好' },
  ]

  const reviews = await Promise.all(
    reviewsData.map(r =>
      prisma.review.create({
        data: {
          gameId: games[r.gameIndex].id,
          reviewerId: users[r.reviewerIndex].id,
          receiverId: users[r.receiverIndex].id,
          rating: r.rating,
          tags: r.tags,
          comment: r.comment
        }
      })
    )
  )

  console.log(`创建了 ${reviews.length} 条评价`)

  const merchantReviewsData = [
    { merchantIndex: 0, userIndex: 0, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 5, comment: '环境非常好，老板很热情，下次还会来！空调给力，茶水免费' },
    { merchantIndex: 0, userIndex: 1, rating: 5, environmentRating: 5, serviceRating: 4, facilityRating: 5, comment: '设施齐全，性价比很高，VIP包间很宽敞' },
    { merchantIndex: 0, userIndex: 2, rating: 4, environmentRating: 4, serviceRating: 4, facilityRating: 4, comment: '整体不错，就是停车位有点紧张' },
    { merchantIndex: 0, userIndex: 4, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 5, comment: '豪华包间环境一流，自动麻将机很新' },
    { merchantIndex: 1, userIndex: 3, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 5, comment: '自动麻将机很新，打牌很顺手，环境干净' },
    { merchantIndex: 1, userIndex: 4, rating: 4, environmentRating: 4, serviceRating: 5, facilityRating: 4, comment: '服务态度好，营业到凌晨2点，适合夜猫子' },
    { merchantIndex: 1, userIndex: 5, rating: 5, environmentRating: 5, serviceRating: 4, facilityRating: 5, comment: '精品包间设施齐全，商务接待很合适' },
    { merchantIndex: 1, userIndex: 8, rating: 4, environmentRating: 4, serviceRating: 4, facilityRating: 4, comment: '价格合理，环境舒适' },
    { merchantIndex: 2, userIndex: 6, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 4, comment: '茶楼风格，一边喝茶一边打牌，很惬意' },
    { merchantIndex: 2, userIndex: 7, rating: 4, environmentRating: 5, serviceRating: 4, facilityRating: 4, comment: '环境优雅，适合商务接待，茶水很好喝' },
    { merchantIndex: 2, userIndex: 10, rating: 4, environmentRating: 4, serviceRating: 4, facilityRating: 4, comment: '雅间环境不错，停车方便' },
    { merchantIndex: 2, userIndex: 14, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 5, comment: '茶室很安静，适合朋友聚会' },
    { merchantIndex: 3, userIndex: 8, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 5, comment: '高端大气，VIP服务很到位，贵宾厅私密性好' },
    { merchantIndex: 3, userIndex: 9, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 5, comment: '总统套房太棒了，设施顶级，下次聚会还来这' },
    { merchantIndex: 3, userIndex: 6, rating: 5, environmentRating: 5, serviceRating: 4, facilityRating: 5, comment: '服务贴心，环境一流' },
    { merchantIndex: 3, userIndex: 12, rating: 4, environmentRating: 5, serviceRating: 4, facilityRating: 4, comment: '高端棋牌会所，价格稍贵但值得' },
    { merchantIndex: 4, userIndex: 10, rating: 4, environmentRating: 4, serviceRating: 4, facilityRating: 3, comment: '价格实惠，适合日常约局，设施一般' },
    { merchantIndex: 4, userIndex: 11, rating: 4, environmentRating: 4, serviceRating: 5, facilityRating: 3, comment: '干净卫生，老板人很好，性价比高' },
    { merchantIndex: 4, userIndex: 7, rating: 3, environmentRating: 3, serviceRating: 4, facilityRating: 3, comment: '价格便宜，但设施有点旧' },
    { merchantIndex: 4, userIndex: 2, rating: 4, environmentRating: 4, serviceRating: 4, facilityRating: 3, comment: '普通间够用，经济实惠' },
    { merchantIndex: 5, userIndex: 12, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 5, comment: '顶级设施，服务一流，物有所值，金座包间环境超棒' },
    { merchantIndex: 5, userIndex: 13, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 5, comment: '钻石厅太豪华了，朋友都说好，强烈推荐' },
    { merchantIndex: 5, userIndex: 14, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 5, comment: 'VIP服务，设施齐全，停车方便' },
    { merchantIndex: 5, userIndex: 9, rating: 5, environmentRating: 5, serviceRating: 5, facilityRating: 5, comment: '精英局首选，环境和服务都是顶级的' },
    { merchantIndex: 5, userIndex: 4, rating: 5, environmentRating: 5, serviceRating: 4, facilityRating: 5, comment: '银座包间也很不错，性价比高' },
  ]

  const merchantReviews = await Promise.all(
    merchantReviewsData.map(r =>
      prisma.merchantReview.create({
        data: {
          merchantId: merchants[r.merchantIndex].id,
          userId: users[r.userIndex].id,
          rating: r.rating,
          environmentRating: r.environmentRating,
          serviceRating: r.serviceRating,
          facilityRating: r.facilityRating,
          comment: r.comment
        }
      })
    )
  )

  console.log(`创建了 ${merchantReviews.length} 条商家评价`)

  const matchingPoolData = [
    { userId: users[0].id, matchType: 'RANDOM', gameType: 'SICHUAN', skillLevel: 'INTERMEDIATE', status: 'PENDING', expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    { userId: users[3].id, matchType: 'RANDOM', gameType: 'GUANGDONG', skillLevel: 'BEGINNER', status: 'PENDING', expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    { userId: users[6].id, matchType: 'CONDITION', gameType: 'BEIJING', skillLevel: 'BEGINNER', status: 'PENDING', expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    { userId: users[10].id, matchType: 'RANDOM', gameType: 'GUANGDONG', skillLevel: 'BEGINNER', status: 'PENDING', expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    { userId: users[13].id, matchType: 'CONDITION', gameType: 'BEIJING', skillLevel: 'BEGINNER', status: 'PENDING', expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
  ]

  const matchingPool = await Promise.all(
    matchingPoolData.map(m =>
      prisma.matchingPool.create({
        data: m
      })
    )
  )

  console.log(`创建了 ${matchingPool.length} 条匹配池记录`)

  const generateOrderNo = () => `ORD${Date.now()}${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`

  const ordersData = [
    { userId: users[0].id, merchantId: merchants[0].id, roomId: rooms[0].id, scheduledDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), startTime: '14:00', endTime: '18:00', duration: 4, originalPrice: 200, finalPrice: 200, status: 'COMPLETED' },
    { userId: users[1].id, merchantId: merchants[1].id, roomId: rooms[5].id, scheduledDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), startTime: '10:00', endTime: '14:00', duration: 4, originalPrice: 240, finalPrice: 240, status: 'COMPLETED' },
    { userId: users[2].id, merchantId: merchants[2].id, roomId: rooms[8].id, scheduledDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), startTime: '15:00', endTime: '19:00', duration: 4, originalPrice: 160, finalPrice: 160, status: 'COMPLETED' },
    { userId: users[4].id, merchantId: merchants[0].id, roomId: rooms[2].id, scheduledDate: new Date(), startTime: '10:00', endTime: '14:00', duration: 4, originalPrice: 400, finalPrice: 400, status: 'IN_PROGRESS' },
    { userId: users[5].id, merchantId: merchants[1].id, roomId: rooms[6].id, scheduledDate: new Date(), startTime: '13:00', endTime: '17:00', duration: 4, originalPrice: 240, finalPrice: 240, status: 'IN_PROGRESS' },
    { userId: users[7].id, merchantId: merchants[4].id, roomId: rooms[14].id, scheduledDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), startTime: '09:00', endTime: '13:00', duration: 4, originalPrice: 100, finalPrice: 100, status: 'COMPLETED' },
    { userId: users[9].id, merchantId: merchants[5].id, roomId: rooms[17].id, scheduledDate: new Date(), startTime: '11:00', endTime: '16:00', duration: 5, originalPrice: 600, finalPrice: 600, status: 'IN_PROGRESS' },
    { userId: users[12].id, merchantId: merchants[3].id, roomId: rooms[11].id, scheduledDate: new Date(Date.now() + 12 * 60 * 60 * 1000), startTime: '14:00', endTime: '18:00', duration: 4, originalPrice: 480, finalPrice: 480, status: 'PENDING' },
    { userId: users[14].id, merchantId: merchants[2].id, roomId: rooms[9].id, scheduledDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000), startTime: '10:00', endTime: '14:00', duration: 4, originalPrice: 160, finalPrice: 160, status: 'PENDING' },
  ]

  const orders = await Promise.all(
    ordersData.map(o =>
      prisma.order.create({
        data: {
          orderNo: generateOrderNo(),
          ...o
        }
      })
    )
  )

  console.log(`创建了 ${orders.length} 条订单`)

  console.log('\n========== 测试账号信息 ==========')
  console.log('\n【C端用户账号】')
  console.log('手机号: 13800138001 - 13800138015, 密码统一: 123456')
  console.log('\n【商家账号】')
  console.log('手机号: 13900139001 - 13900139006, 密码统一: 123456')
  console.log('\n===================================')

  console.log('\n测试数据创建完成！')
  console.log(`- 用户: ${users.length} 个`)
  console.log(`- 商家: ${merchants.length} 个`)
  console.log(`- 房间: ${rooms.length} 个`)
  console.log(`- 组局: ${games.length} 个`)
  console.log(`- 用户评价: ${reviews.length} 条`)
  console.log(`- 商家评价: ${merchantReviews.length} 条`)
  console.log(`- 匹配池: ${matchingPool.length} 条`)
  console.log(`- 订单: ${orders.length} 条`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
