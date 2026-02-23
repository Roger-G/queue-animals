const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const col = db.collection('scores_daily');

function getDateKey(inputDate) {
  if (inputDate) return inputDate;
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

exports.main = async (event) => {
  const date = getDateKey(event.date);
  const topN = Number(event.topN || 10);
  const res = await col
    .where({ date })
    .orderBy('bestPlaced', 'desc')
    .orderBy('winCount', 'desc')
    .limit(topN)
    .get();

  return {
    list: res.data.map((item) => ({
      openid: item.openid,
      bestPlaced: item.bestPlaced || 0,
      winCount: item.winCount || 0
    }))
  };
};
