/** BD09 → GCJ02（与 H5 geoCoordConvert.ts 一致，供 wx.openLocation 使用） */

const PI = Math.PI

function outOfChina(lat, lon) {
  return lon < 72.004 || lon > 137.8347 || lat < 0.8293 || lat > 55.8271
}

function bd09llToGcj02(lat, lon) {
  const x = lon - 0.0065
  const y = lat - 0.006
  const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * PI * 3000.0 / 180.0)
  const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * PI * 3000.0 / 180.0)
  return { latitude: z * Math.sin(theta), longitude: z * Math.cos(theta) }
}

function toGcj02(lat, lon, coordType) {
  if (coordType === 'bd09ll' && !outOfChina(lat, lon)) {
    return bd09llToGcj02(lat, lon)
  }
  return { latitude: lat, longitude: lon }
}

module.exports = {
  toGcj02,
}
