<?php
header("Content-Type: application/json; charset=UTF-8");

/* =========================
   共通：JSON取得
   ========================= */
function getJson($url) {
    $ch = curl_init();
    curl_setopt_array($ch, [
        CURLOPT_URL => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 5,
        CURLOPT_SSL_VERIFYPEER => false
    ]);
    $response = curl_exec($ch);
    curl_close($ch);
    return $response;
}

/* =========================
   震度変換
   ========================= */
function convertScale($scale) {
    return match($scale) {
        10 => "1",
        20 => "2",
        30 => "3",
        40 => "4",
        45 => "5弱",
        50 => "5強",
        55 => "6弱",
        60 => "6強",
        70 => "7",
        default => "-"
    };
}

$result = [
    "eew" => null,
    "recent" => []
];

/* =========================
   ① 緊急地震速報（EEW）
   code=556
   ========================= */
$eewJson = getJson("https://api.p2pquake.net/v2/history?codes=556&limit=1");

if ($eewJson) {
    $eewData = json_decode($eewJson, true);

    if (!empty($eewData[0]["earthquake"])) {
        $eq = $eewData[0]["earthquake"];
        $scale = $eq["maxScale"] ?? 0;

        $result["eew"] = [
            "hypocenter" => $eq["hypocenter"]["name"] ?? "不明",
            "magnitude"  => $eq["hypocenter"]["magnitude"] ?? "?",
            "scale"      => convertScale($scale),
            "alert"      => ($scale >= 45) // 震度5弱以上でアラート扱い
        ];
    }
}

/* =========================
   ② 最近の地震
   code=551
   ========================= */
$recentJson = getJson("https://api.p2pquake.net/v2/history?codes=551&limit=5");

if ($recentJson) {
    $recentData = json_decode($recentJson, true);

    if (is_array($recentData)) {
        foreach ($recentData as $item) {
            if (!empty($item["earthquake"])) {
                $eq = $item["earthquake"];
                $scale = $eq["maxScale"] ?? 0;

                $result["recent"][] = [
                    "time" => date("H:i:s", strtotime($item["time"])),
                    "place" => $eq["hypocenter"]["name"] ?? "不明",
                    "magnitude" => $eq["hypocenter"]["magnitude"] ?? "?",
                    "scale" => convertScale($scale)
                ];
            }
        }
    }
}

echo json_encode($result, JSON_UNESCAPED_UNICODE);
