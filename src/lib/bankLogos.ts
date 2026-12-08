// GENERATED from the public VietQR bank list (https://api.vietqr.io/v2/banks).
// Logos are in public/bank-logos/. Bank logos are trademarks of their banks and
// are used here only to identify the bank.

export interface KnownBank {
  code: string;
  /** Short display name, e.g. "Vietcombank". */
  name: string;
  /** Official Vietnamese name. */
  fullName: string;
  file: string;
  /** "other" = e-wallets and finance companies (no savings accounts). */
  kind: "bank" | "other";
  aliases: string[];
}

export const KNOWN_BANKS: KnownBank[] = [
  {
    "code": "ICB",
    "name": "VietinBank",
    "fullName": "Ngân hàng TMCP Công thương Việt Nam",
    "file": "icb.webp",
    "kind": "bank",
    "aliases": [
      "Vietin",
      "Cong Thuong"
    ]
  },
  {
    "code": "VCB",
    "name": "Vietcombank",
    "fullName": "Ngân hàng TMCP Ngoại Thương Việt Nam",
    "file": "vcb.webp",
    "kind": "bank",
    "aliases": [
      "Ngoai Thuong",
      "Vietcom"
    ]
  },
  {
    "code": "BIDV",
    "name": "BIDV",
    "fullName": "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam",
    "file": "bidv.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "VBA",
    "name": "Agribank",
    "fullName": "Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam",
    "file": "vba.webp",
    "kind": "bank",
    "aliases": [
      "Agri"
    ]
  },
  {
    "code": "OCB",
    "name": "OCB",
    "fullName": "Ngân hàng TMCP Phương Đông",
    "file": "ocb.webp",
    "kind": "bank",
    "aliases": [
      "Phuong Dong",
      "Orient"
    ]
  },
  {
    "code": "MB",
    "name": "MBBank",
    "fullName": "Ngân hàng TMCP Quân đội",
    "file": "mb.webp",
    "kind": "bank",
    "aliases": [
      "MB Bank",
      "Quan Doi",
      "Military Bank"
    ]
  },
  {
    "code": "TCB",
    "name": "Techcombank",
    "fullName": "Ngân hàng TMCP Kỹ thương Việt Nam",
    "file": "tcb.webp",
    "kind": "bank",
    "aliases": [
      "Techcom"
    ]
  },
  {
    "code": "ACB",
    "name": "ACB",
    "fullName": "Ngân hàng TMCP Á Châu",
    "file": "acb.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "VPB",
    "name": "VPBank",
    "fullName": "Ngân hàng TMCP Việt Nam Thịnh Vượng",
    "file": "vpb.webp",
    "kind": "bank",
    "aliases": [
      "VP Bank"
    ]
  },
  {
    "code": "TPB",
    "name": "TPBank",
    "fullName": "Ngân hàng TMCP Tiên Phong",
    "file": "tpb.webp",
    "kind": "bank",
    "aliases": [
      "TP Bank",
      "Tien Phong"
    ]
  },
  {
    "code": "STB",
    "name": "Sacombank",
    "fullName": "Ngân hàng TMCP Sài Gòn Tài Lộc",
    "file": "sacombank.webp",
    "kind": "bank",
    "aliases": [
      "Sacom",
      "Sai Gon Thuong Tin"
    ]
  },
  {
    "code": "HDB",
    "name": "HDBank",
    "fullName": "Ngân hàng TMCP Phát triển Thành phố Hồ Chí Minh",
    "file": "hdb.webp",
    "kind": "bank",
    "aliases": [
      "HD Bank"
    ]
  },
  {
    "code": "VCCB",
    "name": "VietCapitalBank",
    "fullName": "Ngân hàng TMCP Bản Việt",
    "file": "vccb.webp",
    "kind": "bank",
    "aliases": [
      "Ban Viet",
      "Viet Capital",
      "BVBank"
    ]
  },
  {
    "code": "SCB",
    "name": "SCB",
    "fullName": "Ngân hàng TMCP Sài Gòn",
    "file": "scb.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "VIB",
    "name": "VIB",
    "fullName": "Ngân hàng TMCP Quốc tế Việt Nam",
    "file": "vib.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "SHB",
    "name": "SHB",
    "fullName": "Ngân hàng TMCP Sài Gòn - Hà Nội",
    "file": "shb.webp",
    "kind": "bank",
    "aliases": [
      "Sai Gon Ha Noi"
    ]
  },
  {
    "code": "EIB",
    "name": "Eximbank",
    "fullName": "Ngân hàng TMCP Xuất Nhập khẩu Việt Nam",
    "file": "eib.webp",
    "kind": "bank",
    "aliases": [
      "Exim"
    ]
  },
  {
    "code": "MSB",
    "name": "MSB",
    "fullName": "Ngân hàng TMCP Hàng Hải",
    "file": "msb.webp",
    "kind": "bank",
    "aliases": [
      "Maritime Bank",
      "Hang Hai"
    ]
  },
  {
    "code": "CAKE",
    "name": "CAKE",
    "fullName": "TMCP Việt Nam Thịnh Vượng - Ngân hàng số CAKE by VPBank",
    "file": "cake.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "Ubank",
    "name": "Ubank",
    "fullName": "TMCP Việt Nam Thịnh Vượng - Ngân hàng số Ubank by VPBank",
    "file": "ubank.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "VTLMONEY",
    "name": "ViettelMoney",
    "fullName": "Tổng Công ty Dịch vụ số Viettel - Chi nhánh tập đoàn công nghiệp viễn thông Quân Đội",
    "file": "vtlmoney.webp",
    "kind": "other",
    "aliases": []
  },
  {
    "code": "TIMO",
    "name": "Timo",
    "fullName": "Ngân hàng số Timo by Ban Viet Bank (Timo by Ban Viet Bank)",
    "file": "timo.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "VNPTMONEY",
    "name": "VNPTMoney",
    "fullName": "Trung tâm dịch vụ tài chính số VNPT- Chi nhánh Tổng công ty truyền thông (VNPT Fintech)",
    "file": "vnptmoney.webp",
    "kind": "other",
    "aliases": []
  },
  {
    "code": "SGICB",
    "name": "SaigonBank",
    "fullName": "Ngân hàng TMCP Sài Gòn Công Thương",
    "file": "sgicb.webp",
    "kind": "bank",
    "aliases": [
      "Saigon Bank"
    ]
  },
  {
    "code": "BAB",
    "name": "BacABank",
    "fullName": "Ngân hàng TMCP Bắc Á",
    "file": "bab.webp",
    "kind": "bank",
    "aliases": [
      "Bac A"
    ]
  },
  {
    "code": "PVCB",
    "name": "PVcomBank",
    "fullName": "Ngân hàng TMCP Đại Chúng Việt Nam",
    "file": "pvcb.webp",
    "kind": "bank",
    "aliases": [
      "PVcom",
      "Dai Chung"
    ]
  },
  {
    "code": "PVDB",
    "name": "PVcomBank Pay",
    "fullName": "Ngân hàng số PVcomBank",
    "file": "pvcb-pay.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "momo",
    "name": "MoMo",
    "fullName": "CTCP Dịch Vụ Di Động Trực Tuyến",
    "file": "momo.webp",
    "kind": "other",
    "aliases": []
  },
  {
    "code": "MBV",
    "name": "MBV",
    "fullName": "Ngân hàng TNHH MTV Việt Nam Hiện Đại",
    "file": "mbv.webp",
    "kind": "bank",
    "aliases": [
      "OceanBank",
      "Dai Duong"
    ]
  },
  {
    "code": "NCB",
    "name": "NCB",
    "fullName": "Ngân hàng TMCP Quốc Dân",
    "file": "ncb.webp",
    "kind": "bank",
    "aliases": [
      "Quoc Dan"
    ]
  },
  {
    "code": "SHBVN",
    "name": "ShinhanBank",
    "fullName": "Ngân hàng TNHH MTV Shinhan Việt Nam",
    "file": "shbvn.webp",
    "kind": "bank",
    "aliases": [
      "Shinhan"
    ]
  },
  {
    "code": "ABB",
    "name": "ABBANK",
    "fullName": "Ngân hàng TMCP An Bình",
    "file": "abb.webp",
    "kind": "bank",
    "aliases": [
      "An Binh"
    ]
  },
  {
    "code": "VAB",
    "name": "VietABank",
    "fullName": "Ngân hàng TMCP Việt Á",
    "file": "vab.webp",
    "kind": "bank",
    "aliases": [
      "Viet A"
    ]
  },
  {
    "code": "NAB",
    "name": "NamABank",
    "fullName": "Ngân hàng TMCP Nam Á",
    "file": "nab.webp",
    "kind": "bank",
    "aliases": [
      "Nam A"
    ]
  },
  {
    "code": "PGB",
    "name": "PGBank",
    "fullName": "Ngân hàng TMCP Thịnh vượng và Phát triển",
    "file": "pgb.webp",
    "kind": "bank",
    "aliases": [
      "PG Bank",
      "Xang Dau"
    ]
  },
  {
    "code": "VIETBANK",
    "name": "VietBank",
    "fullName": "Ngân hàng TMCP Việt Nam Thương Tín",
    "file": "vietbank.webp",
    "kind": "bank",
    "aliases": [
      "Viet Nam Thuong Tin"
    ]
  },
  {
    "code": "BVB",
    "name": "BaoVietBank",
    "fullName": "Ngân hàng TMCP Bảo Việt",
    "file": "bvb.webp",
    "kind": "bank",
    "aliases": [
      "Bao Viet"
    ]
  },
  {
    "code": "SEAB",
    "name": "SeABank",
    "fullName": "Ngân hàng TMCP Đông Nam Á",
    "file": "seab.webp",
    "kind": "bank",
    "aliases": [
      "SeA Bank",
      "Dong Nam A"
    ]
  },
  {
    "code": "COOPBANK",
    "name": "COOPBANK",
    "fullName": "Ngân hàng Hợp tác xã Việt Nam",
    "file": "coopbank.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "LPB",
    "name": "LPBank",
    "fullName": "Ngân hàng TMCP Lộc Phát Việt Nam",
    "file": "lpbank.webp",
    "kind": "bank",
    "aliases": [
      "LienVietPostBank",
      "LienViet",
      "Loc Phat",
      "LP Bank"
    ]
  },
  {
    "code": "KLB",
    "name": "KienLongBank",
    "fullName": "Ngân hàng TMCP Kiên Long",
    "file": "klb.webp",
    "kind": "bank",
    "aliases": [
      "Kien Long"
    ]
  },
  {
    "code": "KBank",
    "name": "KBank",
    "fullName": "Ngân hàng Đại chúng TNHH Kasikornbank",
    "file": "kbank.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "KEBHANAHN",
    "name": "KEBHANAHN",
    "fullName": "Ngân hàng KEB Hana – Chi nhánh Hà Nội",
    "file": "kebhanahn.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "CUBHCM",
    "name": "CUBHCM",
    "fullName": "Ngân hàng Cathay United Bank – Chi nhánh Hồ Chí Minh",
    "file": "cub.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "MAFC",
    "name": "MAFC",
    "fullName": "Công ty Tài chính TNHH MTV Mirae Asset (Việt Nam)",
    "file": "mafc.webp",
    "kind": "other",
    "aliases": []
  },
  {
    "code": "TNEX",
    "name": "TNEX",
    "fullName": "TNEX by MSB",
    "file": "tnex.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "ZALOPAY",
    "name": "ZaloPay",
    "fullName": "Ví điện tử ZaloPay",
    "file": "zalopay.webp",
    "kind": "other",
    "aliases": []
  },
  {
    "code": "BAOKIM",
    "name": "BaoKim",
    "fullName": "Công ty Cổ phần Thương mại Điện tử Bảo Kim",
    "file": "baokim.webp",
    "kind": "other",
    "aliases": []
  },
  {
    "code": "KEBHANAHCM",
    "name": "KEBHanaHCM",
    "fullName": "Ngân hàng KEB Hana – Chi nhánh Thành phố Hồ Chí Minh",
    "file": "kebhanahcm.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "VBSP",
    "name": "VBSP",
    "fullName": "Ngân hàng Chính sách Xã hội",
    "file": "vbsp.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "MVAS",
    "name": "MVAS",
    "fullName": "Trung tâm Dịch vụ số Mobifone – Chi nhánh Tổng Công ty viễn thông Mobifone",
    "file": "mvas.webp",
    "kind": "other",
    "aliases": []
  },
  {
    "code": "ICBC",
    "name": "ICBC",
    "fullName": "Ngân hàng Công thương Trung Quốc – Chi nhánh thành phố Hà Nội",
    "file": "icbc.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "ESUN",
    "name": "ESUN",
    "fullName": "Ngân hàng Thương mại TNHH E.SUN – Chi nhánh Đồng Nai (ESUNBANK)",
    "file": "esun.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "BSP",
    "name": "BSP",
    "fullName": "Ngân hàng SinoPac - Chi nhánh Thành phố Hồ Chí Minh",
    "file": "bsp.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "BOCHK",
    "name": "BOCHK",
    "fullName": "Ngân hàng Bank of China (Hong Kong) Limited – Chi nhánh Hồ Chí Minh",
    "file": "bochk.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "BNP HN",
    "name": "BNP HN",
    "fullName": "Ngân hàng BNP Paribas – Chi nhánh Hà Nội",
    "file": "bnp.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "BIDC",
    "name": "BIDC",
    "fullName": "Ngân hàng Đầu Tư Và Phát Triển Campuchia - Chi nhánh Hà Nội",
    "file": "bidc.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "BNP HCM",
    "name": "BNP HCM",
    "fullName": "Ngân hàng BNP Paribas – Chi nhánh Thành phố Hồ Chí Minh",
    "file": "bnp.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "VICASSO",
    "name": "ViCasso",
    "fullName": "Ví Casso by Bảo Kim",
    "file": "vicasso.webp",
    "kind": "other",
    "aliases": []
  },
  {
    "code": "IVB",
    "name": "IndovinaBank",
    "fullName": "Ngân hàng TNHH Indovina",
    "file": "ivb.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "CBB",
    "name": "CBBank",
    "fullName": "Ngân hàng Thương mại trách nhiệm hữu hạn một thành viên Ngoại thương Công nghệ số (Vietcombank Neo Limited)",
    "file": "vcbneo.webp",
    "kind": "bank",
    "aliases": [
      "Vietcombank Neo",
      "CB Bank",
      "Xay Dung"
    ]
  },
  {
    "code": "CIMB",
    "name": "CIMB",
    "fullName": "Ngân hàng TNHH MTV CIMB Việt Nam",
    "file": "cimb.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "DBS",
    "name": "DBSBank",
    "fullName": "DBS Bank Ltd - Chi nhánh Thành phố Hồ Chí Minh",
    "file": "dbs.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "Vikki",
    "name": "Vikki",
    "fullName": "Ngân hàng TNHH Một thành viên số Vikki",
    "file": "dob.webp",
    "kind": "bank",
    "aliases": [
      "Dong A",
      "DongA Bank"
    ]
  },
  {
    "code": "GPB",
    "name": "GPBank",
    "fullName": "Ngân hàng Thương mại TNHH MTV Dầu Khí Toàn Cầu",
    "file": "gpb.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "HLBVN",
    "name": "HongLeong",
    "fullName": "Ngân hàng TNHH MTV Hong Leong Việt Nam",
    "file": "hlbvn.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "HSBC",
    "name": "HSBC",
    "fullName": "Ngân hàng TNHH MTV HSBC (Việt Nam)",
    "file": "hsbc.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "IBK - HN",
    "name": "IBKHN",
    "fullName": "Ngân hàng Công nghiệp Hàn Quốc - Chi nhánh Hà Nội",
    "file": "ibk.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "IBK - HCM",
    "name": "IBKHCM",
    "fullName": "Ngân hàng Công nghiệp Hàn Quốc - Chi nhánh TP. Hồ Chí Minh",
    "file": "ibk.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "CITIBANK",
    "name": "Citibank",
    "fullName": "Ngân hàng Citibank, N.A. - Chi nhánh Hà Nội",
    "file": "citibank.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "NHB HN",
    "name": "Nonghyup",
    "fullName": "Ngân hàng Nonghyup - Chi nhánh Hà Nội",
    "file": "nhb-hn.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "PBVN",
    "name": "PublicBank",
    "fullName": "Ngân hàng TNHH MTV Public Việt Nam",
    "file": "pbvn.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "SCVN",
    "name": "StandardChartered",
    "fullName": "Ngân hàng TNHH MTV Standard Chartered Bank Việt Nam",
    "file": "scvn.webp",
    "kind": "bank",
    "aliases": [
      "Standard Chartered"
    ]
  },
  {
    "code": "UOB",
    "name": "UnitedOverseas",
    "fullName": "Ngân hàng United Overseas - Chi nhánh TP. Hồ Chí Minh",
    "file": "uob.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "VRB",
    "name": "VRB",
    "fullName": "Ngân hàng Liên doanh Việt - Nga",
    "file": "vrb.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "WVN",
    "name": "Woori",
    "fullName": "Ngân hàng TNHH MTV Woori Việt Nam",
    "file": "wvn.webp",
    "kind": "bank",
    "aliases": [
      "Woori Bank"
    ]
  },
  {
    "code": "KBHN",
    "name": "KookminHN",
    "fullName": "Ngân hàng Kookmin - Chi nhánh Hà Nội",
    "file": "kb.webp",
    "kind": "bank",
    "aliases": []
  },
  {
    "code": "KBHCM",
    "name": "KookminHCM",
    "fullName": "Ngân hàng Kookmin - Chi nhánh Thành phố Hồ Chí Minh",
    "file": "kb.webp",
    "kind": "bank",
    "aliases": []
  }
];

/** "Ngân hàng TMCP Việt Á" -> "vieta": lower case, no accents, no spaces/punctuation, no generic words. */
export function bankKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/ngan hang|thuong mai co phan|tmcp|tnhh|mtv|viet nam/g, " ")
    .replace(/[^a-z0-9]/g, "")
    .replace(/bank$/, "");
}

const INDEX = new Map<string, KnownBank>();
for (const b of KNOWN_BANKS) {
  for (const n of [b.code, b.name, b.fullName, ...b.aliases]) {
    const k = bankKey(n);
    if (k && !INDEX.has(k)) INDEX.set(k, b);
  }
}

/** The well-known Vietnamese bank a name refers to, e.g. "VietinBank" or "VCB". */
export function findKnownBank(name: string): KnownBank | undefined {
  const k = bankKey(name);
  return k ? INDEX.get(k) : undefined;
}

/** Logo path for a well-known Vietnamese bank name. */
export function knownBankLogo(name: string): string | undefined {
  const b = findKnownBank(name);
  return b && `/bank-logos/${b.file}`;
}
