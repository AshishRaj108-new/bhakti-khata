/**
 * Every day of the account, read from the server once and then kept right by what this phone saves and sees.
 * Analysis and Calendar both need all days: without this a year of them (365 reads) was fetched at each opening.
 * After ten minutes they are read again, for changes made on another device. `read()` gives { days, sure };
 * an answer that is not sure (no internet, only what this phone had) is used but not kept.
 */
export function dayCache(read, keepFor = 10 * 60000) {
  let got = null
  return {
    async get(who, fresh = false) {
      if (fresh || !got || got.who !== who || Date.now() - got.at > keepFor) got = { who, at: Date.now(), answer: read() }
      const mine = got
      try { const { days, sure } = await mine.answer; if (!sure && got === mine) got = null; return { ...days } }
      catch (e) { if (got === mine) got = null; throw e }
    },
    put(who, date, day) { if (got?.who === who) got.answer.then(({ days }) => { if (day) days[date] = day; else delete days[date] }, () => {}) },
    clear() { got = null },
  }
}
