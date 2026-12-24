use chrono::{Datelike, NaiveDate, Weekday};
use crate::domain::models::NationalHoliday;

pub const ANNUAL_LEAVE_MAX_DAYS: i32 = 12;

/// Daftar Hari Libur Nasional Indonesia (2025, 2026, 2027) untuk perhitungan hari kerja cuti.
pub fn indonesian_holidays(year: i32) -> Vec<NationalHoliday> {
    let raw: &[(i32, u32, u32, &'static str)] = match year {
        2025 => &[
            (2025, 1, 1, "Tahun Baru Masehi"),
            (2025, 1, 27, "Isra Mikraj Nabi Muhammad SAW"),
            (2025, 1, 29, "Tahun Baru Imlek 2576"),
            (2025, 3, 29, "Hari Suci Nyepi"),
            (2025, 3, 31, "Hari Raya Idul Fitri 1446 H"),
            (2025, 4, 1, "Hari Raya Idul Fitri 1446 H"),
            (2025, 4, 18, "Wafat Yesus Kristus"),
            (2025, 5, 1, "Hari Buruh Internasional"),
            (2025, 5, 12, "Hari Raya Waisak 2569"),
            (2025, 5, 29, "Kenaikan Yesus Kristus"),
            (2025, 6, 1, "Hari Lahir Pancasila"),
            (2025, 6, 6, "Hari Raya Idul Adha 1446 H"),
            (2025, 6, 27, "Tahun Baru Islam 1447 H"),
            (2025, 8, 17, "Hari Kemerdekaan RI"),
            (2025, 9, 5, "Maulid Nabi Muhammad SAW"),
            (2025, 12, 25, "Hari Raya Natal"),
        ],
        2026 => &[
            (2026, 1, 1, "Tahun Baru Masehi"),
            (2026, 1, 16, "Isra Mikraj Nabi Muhammad SAW"),
            (2026, 2, 17, "Tahun Baru Imlek 2577"),
            (2026, 3, 19, "Hari Suci Nyepi"),
            (2026, 3, 20, "Hari Raya Idul Fitri 1447 H"),
            (2026, 3, 21, "Hari Raya Idul Fitri 1447 H"),
            (2026, 4, 3, "Wafat Yesus Kristus"),
            (2026, 5, 1, "Hari Buruh Internasional"),
            (2026, 5, 14, "Kenaikan Yesus Kristus"),
            (2026, 5, 27, "Hari Raya Idul Adha 1447 H"),
            (2026, 5, 31, "Hari Raya Waisak 2570"),
            (2026, 6, 1, "Hari Lahir Pancasila"),
            (2026, 6, 16, "Tahun Baru Islam 1448 H"),
            (2026, 8, 17, "Hari Kemerdekaan RI"),
            (2026, 8, 25, "Maulid Nabi Muhammad SAW"),
            (2026, 12, 25, "Hari Raya Natal"),
        ],
        2027 => &[
            (2027, 1, 1, "Tahun Baru Masehi"),
            (2027, 1, 5, "Isra Mikraj Nabi Muhammad SAW"),
            (2027, 2, 6, "Tahun Baru Imlek 2578"),
            (2027, 3, 9, "Hari Suci Nyepi"),
            (2027, 3, 10, "Hari Raya Idul Fitri 1448 H"),
            (2027, 3, 11, "Hari Raya Idul Fitri 1448 H"),
            (2027, 3, 26, "Wafat Yesus Kristus"),
            (2027, 5, 1, "Hari Buruh Internasional"),
            (2027, 5, 6, "Kenaikan Yesus Kristus"),
            (2027, 5, 16, "Hari Raya Idul Adha 1448 H"),
            (2027, 5, 20, "Hari Raya Waisak 2571"),
            (2027, 6, 1, "Hari Lahir Pancasila"),
            (2027, 6, 6, "Tahun Baru Islam 1449 H"),
            (2027, 8, 17, "Hari Kemerdekaan RI"),
            (2027, 8, 15, "Maulid Nabi Muhammad SAW"),
            (2027, 12, 25, "Hari Raya Natal"),
        ],
        _ => &[],
    };

    raw.iter()
        .filter_map(|&(y, m, d, name)| {
            NaiveDate::from_ymd_opt(y, m, d).map(|date| NationalHoliday { date, name })
        })
        .collect()
}

pub fn holiday_name(date: NaiveDate) -> Option<&'static str> {
    indonesian_holidays(date.year())
        .into_iter()
        .find(|h| h.date == date)
        .map(|h| h.name)
}

pub fn is_weekend(date: NaiveDate) -> bool {
    matches!(date.weekday(), Weekday::Sat | Weekday::Sun)
}

pub fn is_working_day(date: NaiveDate) -> bool {
    !is_weekend(date) && holiday_name(date).is_none()
}

/// Hitung jumlah hari kerja (tidak termasuk Sabtu, Minggu, dan tanggal merah nasional)
/// secara inklusif antara `start` dan `end`.
pub fn count_working_days(start: NaiveDate, end: NaiveDate) -> Result<i32, String> {
    if end < start {
        return Err("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.".to_string());
    }
    let mut count = 0;
    let mut cur = start;
    while cur <= end {
        if is_working_day(cur) {
            count += 1;
        }
        cur = cur
            .succ_opt()
            .ok_or_else(|| "Rentang tanggal tidak valid.".to_string())?;
    }
    Ok(count)
}
