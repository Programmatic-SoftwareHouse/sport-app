import 'package:cloud_firestore/cloud_firestore.dart';

// ── Object types that can be placed on the canvas ──────────────────────────

enum DrawingObjectType {
  player,
  ball,
  cone,
  goal,
  ladder,
  hurdle,
  pole,
  mannequin,
  flag,
  circle,
  rectangle,
  line,
  arrow,
  dashedLine,
  text,
  zone,
}

enum PlayerColor { orange, yellow, green, red, blue, purple, black, gray }

const kPlayerColors = {
  PlayerColor.orange: 0xFFF97316,
  PlayerColor.yellow: 0xFFEAB308,
  PlayerColor.green:  0xFF22C55E,
  PlayerColor.red:    0xFFEF4444,
  PlayerColor.blue:   0xFF3B82F6,
  PlayerColor.purple: 0xFFA855F7,
  PlayerColor.black:  0xFF171717,
  PlayerColor.gray:   0xFF6B7280,
};

class DrawingObject {
  final String id;
  final DrawingObjectType type;
  double x;
  double y;
  double? width;
  double? height;
  double? radius;
  double rotation;
  String? fill;
  String? stroke;
  double strokeWidth;
  String? text;
  double? fontSize;
  List<double>? points;
  PlayerColor playerColor;
  String? playerNumber;

  DrawingObject({
    required this.id,
    required this.type,
    required this.x,
    required this.y,
    this.width,
    this.height,
    this.radius,
    this.rotation = 0,
    this.fill,
    this.stroke,
    this.strokeWidth = 2,
    this.text,
    this.fontSize,
    this.points,
    this.playerColor = PlayerColor.orange,
    this.playerNumber,
  });

  DrawingObject copyWith({
    double? x,
    double? y,
    double? width,
    double? height,
    double? radius,
    double? rotation,
    String? playerNumber,
    PlayerColor? playerColor,
  }) {
    return DrawingObject(
      id: id,
      type: type,
      x: x ?? this.x,
      y: y ?? this.y,
      width: width ?? this.width,
      height: height ?? this.height,
      radius: radius ?? this.radius,
      rotation: rotation ?? this.rotation,
      fill: fill,
      stroke: stroke,
      strokeWidth: strokeWidth,
      text: text,
      fontSize: fontSize,
      points: points,
      playerColor: playerColor ?? this.playerColor,
      playerNumber: playerNumber ?? this.playerNumber,
    );
  }

  Map<String, dynamic> toMap() => {
        'id': id,
        'type': type.name,
        'x': x,
        'y': y,
        if (width != null) 'width': width,
        if (height != null) 'height': height,
        if (radius != null) 'radius': radius,
        'rotation': rotation,
        if (fill != null) 'fill': fill,
        if (stroke != null) 'stroke': stroke,
        'strokeWidth': strokeWidth,
        if (text != null) 'text': text,
        if (fontSize != null) 'fontSize': fontSize,
        if (points != null) 'points': points,
        'playerColor': playerColor.name,
        if (playerNumber != null) 'playerNumber': playerNumber,
      };

  /// Converts web app's kebab-case type strings to Flutter camelCase enum names.
  static String _normalizeTypeName(String raw) {
    const map = {
      'dashed-line': 'dashedLine',
      'curved-arrow': 'arrow',
      'curved_arrow': 'arrow',
      'dashed_line': 'dashedLine',
    };
    return map[raw] ?? raw;
  }

  factory DrawingObject.fromMap(Map<String, dynamic> m) {
    final rawType = m['type']?.toString() ?? '';
    return DrawingObject(
      id: m['id']?.toString() ?? '',
      type: DrawingObjectType.values.firstWhere(
        (e) => e.name == _normalizeTypeName(rawType),
        orElse: () => DrawingObjectType.player,
      ),
      x: (m['x'] as num?)?.toDouble() ?? 0,
      y: (m['y'] as num?)?.toDouble() ?? 0,
      width: (m['width'] as num?)?.toDouble(),
      height: (m['height'] as num?)?.toDouble(),
      radius: (m['radius'] as num?)?.toDouble(),
      rotation: (m['rotation'] as num?)?.toDouble() ?? 0,
      fill: m['fill']?.toString(),
      stroke: m['stroke']?.toString(),
      strokeWidth: (m['strokeWidth'] as num?)?.toDouble() ?? 2,
      text: m['text']?.toString(),
      fontSize: (m['fontSize'] as num?)?.toDouble(),
      points: (m['points'] as List?)?.map((e) => (e as num).toDouble()).toList(),
      playerColor: PlayerColor.values.firstWhere(
        (e) => e.name == m['playerColor'],
        orElse: () => PlayerColor.orange,
      ),
      playerNumber: m['playerNumber']?.toString(),
    );
  }
}

// ── A single step / frame in a training plan ───────────────────────────────

class TrainingStep {
  final String id;
  String name;
  int duration; // milliseconds for playback
  List<DrawingObject> objects;
  String? thumbnail;

  TrainingStep({
    required this.id,
    required this.name,
    this.duration = 2000,
    List<DrawingObject>? objects,
    this.thumbnail,
  }) : objects = objects ?? [];

  TrainingStep copyWith({
    String? name,
    int? duration,
    List<DrawingObject>? objects,
  }) =>
      TrainingStep(
        id: id,
        name: name ?? this.name,
        duration: duration ?? this.duration,
        objects: objects ?? List.from(this.objects),
        thumbnail: thumbnail,
      );

  Map<String, dynamic> toMap() => {
        'id': id,
        'name': name,
        'duration': duration,
        'objects': objects.map((o) => o.toMap()).toList(),
        if (thumbnail != null) 'thumbnail': thumbnail,
      };

  factory TrainingStep.fromMap(Map<String, dynamic> m) => TrainingStep(
        id: m['id']?.toString() ?? '',
        name: m['name']?.toString() ?? 'Step',
        duration: (m['duration'] as num?)?.toInt() ?? 2000,
        objects: (m['objects'] as List? ?? [])
            .map((e) => DrawingObject.fromMap(e as Map<String, dynamic>))
            .toList(),
        thumbnail: m['thumbnail']?.toString(),
      );
}

// ── The full training plan document ───────────────────────────────────────

class TrainingPlan {
  final String? id;
  final String clubId;
  String title;
  String? introduction;
  String? description;
  String? keyCoachingPoints;
  List<String> tags;
  int? duration; // minutes
  int? minPlayers;
  String? materials;
  int? ageSpanMin;
  int? ageSpanMax;
  String backgroundType;
  String backgroundCategory; // 'football' | 'football-bw'
  List<TrainingStep> steps;
  String? thumbnail;
  String? gifUrl;
  final String createdBy;
  final DateTime? createdAt;
  DateTime? updatedAt;

  TrainingPlan({
    this.id,
    required this.clubId,
    required this.title,
    this.introduction,
    this.description,
    this.keyCoachingPoints,
    List<String>? tags,
    this.duration,
    this.minPlayers,
    this.materials,
    this.ageSpanMin,
    this.ageSpanMax,
    this.backgroundType = 'tall_full',
    this.backgroundCategory = 'football',
    List<TrainingStep>? steps,
    this.thumbnail,
    this.gifUrl,
    required this.createdBy,
    this.createdAt,
    this.updatedAt,
  })  : tags = tags ?? [],
        steps = steps ?? [];

  Map<String, dynamic> toMap() => {
        'clubId': clubId,
        'title': title,
        if (introduction != null) 'introduction': introduction,
        if (description != null) 'description': description,
        if (keyCoachingPoints != null) 'keyCoachingPoints': keyCoachingPoints,
        'tags': tags,
        if (duration != null) 'duration': duration,
        if (minPlayers != null) 'minPlayers': minPlayers,
        if (materials != null) 'materials': materials,
        if (ageSpanMin != null) 'ageSpanMin': ageSpanMin,
        if (ageSpanMax != null) 'ageSpanMax': ageSpanMax,
        'backgroundType': backgroundType,
        'backgroundCategory': backgroundCategory,
        'steps': steps.map((s) => s.toMap()).toList(),
        if (thumbnail != null) 'thumbnail': thumbnail,
        if (gifUrl != null) 'gifUrl': gifUrl,
        'createdBy': createdBy,
        'updatedAt': FieldValue.serverTimestamp(),
      };

  factory TrainingPlan.fromDoc(DocumentSnapshot doc) {
    final m = doc.data() as Map<String, dynamic>;
    return TrainingPlan(
      id: doc.id,
      clubId: m['clubId']?.toString() ?? '',
      title: m['title']?.toString() ?? 'Untitled',
      introduction: m['introduction']?.toString(),
      description: m['description']?.toString(),
      keyCoachingPoints: m['keyCoachingPoints']?.toString(),
      tags: (m['tags'] as List? ?? []).map((e) => e.toString()).toList(),
      duration: (m['duration'] as num?)?.toInt(),
      minPlayers: (m['minPlayers'] as num?)?.toInt(),
      materials: m['materials']?.toString(),
      ageSpanMin: (m['ageSpanMin'] as num?)?.toInt(),
      ageSpanMax: (m['ageSpanMax'] as num?)?.toInt(),
      backgroundType: m['backgroundType']?.toString() ?? 'tall_full',
      backgroundCategory: m['backgroundCategory']?.toString() ?? 'football',
      steps: (m['steps'] as List? ?? [])
          .map((e) => TrainingStep.fromMap(e as Map<String, dynamic>))
          .toList(),
      thumbnail: m['thumbnail']?.toString(),
      gifUrl: m['gifUrl']?.toString(),
      createdBy: m['createdBy']?.toString() ?? '',
      createdAt: (m['createdAt'] as Timestamp?)?.toDate(),
      updatedAt: (m['updatedAt'] as Timestamp?)?.toDate(),
    );
  }
}
