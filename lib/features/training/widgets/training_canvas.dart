import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:nadina/features/training/models/training_models.dart';

// ─────────────────────────────────────────────────────────────────────────────
//  TrainingCanvas
//  A CustomPaint-based canvas that renders a football-field background
//  and all DrawingObjects for a single TrainingStep.
//
//  IMPORTANT: object coordinates (x, y, width, height, radius, points,
//  fontSize) are stored in *absolute pixels* on a fixed 600×600 design
//  surface — exactly like the web app (Konva Stage 600×600). We draw on
//  that virtual surface and scale it to fit the actual widget size, so
//  plans created on the web render identically here.
//
//  When readOnly = false, tapping places a new object of activeTool type,
//  and dragging an existing object moves it.
// ─────────────────────────────────────────────────────────────────────────────

const double kCanvasSize = 600.0;

class TrainingCanvas extends StatefulWidget {
  const TrainingCanvas({
    super.key,
    required this.step,
    required this.backgroundType,
    this.readOnly = false,
    this.activeTool = DrawingObjectType.player,
    this.activePlayerColor = PlayerColor.orange,
    this.onObjectsChanged,
    this.selectedObjectId,
    this.onObjectSelected,
  });

  final TrainingStep step;
  final String backgroundType;
  final bool readOnly;
  final DrawingObjectType activeTool;
  final PlayerColor activePlayerColor;
  final void Function(List<DrawingObject>)? onObjectsChanged;
  final String? selectedObjectId;
  final void Function(String? id)? onObjectSelected;

  @override
  State<TrainingCanvas> createState() => _TrainingCanvasState();
}

class _TrainingCanvasState extends State<TrainingCanvas> {
  String? _draggingId;
  Offset? _dragStartCanvas;
  Offset? _objStartPos;

  /// Scale factor that maps the 600×600 design surface to the widget size.
  double _scaleFor(Size widgetSize) => widgetSize.width / kCanvasSize;

  /// Convert a local (widget) position into design-surface coordinates.
  Offset _toCanvas(Offset local, Size widgetSize) {
    final scale = _scaleFor(widgetSize);
    return Offset(local.dx / scale, local.dy / scale);
  }

  void _onTapDown(TapDownDetails details, Size widgetSize) {
    if (widget.readOnly) return;
    final c = _toCanvas(details.localPosition, widgetSize);

    // Check if tapping an existing object (hit test in canvas space).
    const hitRadius = 30.0;
    for (final obj in widget.step.objects.reversed) {
      if ((c - Offset(obj.x, obj.y)).distance < hitRadius) {
        widget.onObjectSelected?.call(obj.id);
        return;
      }
    }

    // Deselect, then place a new object.
    widget.onObjectSelected?.call(null);
    final newObj = _buildObject(widget.activeTool, c.dx, c.dy);
    widget.onObjectsChanged?.call([...widget.step.objects, newObj]);
  }

  void _onPanStart(DragStartDetails details, Size widgetSize) {
    if (widget.readOnly) return;
    final c = _toCanvas(details.localPosition, widgetSize);
    const hitRadius = 30.0;
    for (final obj in widget.step.objects.reversed) {
      if ((c - Offset(obj.x, obj.y)).distance < hitRadius) {
        setState(() {
          _draggingId = obj.id;
          _dragStartCanvas = c;
          _objStartPos = Offset(obj.x, obj.y);
        });
        return;
      }
    }
  }

  void _onPanUpdate(DragUpdateDetails details, Size widgetSize) {
    if (widget.readOnly || _draggingId == null) return;
    final c = _toCanvas(details.localPosition, widgetSize);
    final delta = c - _dragStartCanvas!;
    final nx = (_objStartPos!.dx + delta.dx).clamp(0.0, kCanvasSize);
    final ny = (_objStartPos!.dy + delta.dy).clamp(0.0, kCanvasSize);
    final updated = widget.step.objects.map((o) {
      if (o.id == _draggingId) return o.copyWith(x: nx, y: ny);
      return o;
    }).toList();
    widget.onObjectsChanged?.call(updated);
  }

  void _onPanEnd(DragEndDetails _) {
    setState(() {
      _draggingId = null;
      _dragStartCanvas = null;
      _objStartPos = null;
    });
  }

  DrawingObject _buildObject(DrawingObjectType type, double x, double y) {
    final id =
        'obj_${DateTime.now().millisecondsSinceEpoch}_${math.Random().nextInt(9999)}';
    return DrawingObject(
      id: id,
      type: type,
      x: x,
      y: y,
      playerColor: widget.activePlayerColor,
    );
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, constraints) {
      final size = Size(constraints.maxWidth, constraints.maxHeight);
      return GestureDetector(
        onTapDown: (d) => _onTapDown(d, size),
        onPanStart: (d) => _onPanStart(d, size),
        onPanUpdate: (d) => _onPanUpdate(d, size),
        onPanEnd: _onPanEnd,
        child: CustomPaint(
          size: size,
          painter: _CanvasPainter(
            step: widget.step,
            backgroundType: widget.backgroundType,
            selectedId: widget.selectedObjectId,
          ),
        ),
      );
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────────────────────

/// Parses a CSS-style hex color ("#rrggbb" or "#rrggbbaa") into a [Color].
Color _parseColor(String? value, Color fallback) {
  if (value == null || value.isEmpty) return fallback;
  var hex = value.trim().replaceFirst('#', '');
  try {
    if (hex.length == 6) {
      return Color(int.parse('FF$hex', radix: 16));
    } else if (hex.length == 8) {
      // CSS is RRGGBBAA, Flutter wants AARRGGBB.
      final rgb = hex.substring(0, 6);
      final a = hex.substring(6, 8);
      return Color(int.parse('$a$rgb', radix: 16));
    } else if (hex.length == 3) {
      final r = hex[0], g = hex[1], b = hex[2];
      return Color(int.parse('FF$r$r$g$g$b$b', radix: 16));
    }
  } catch (_) {}
  return fallback;
}

// ─────────────────────────────────────────────────────────────────────────────
//  CustomPainter
// ─────────────────────────────────────────────────────────────────────────────

class _CanvasPainter extends CustomPainter {
  _CanvasPainter({
    required this.step,
    required this.backgroundType,
    this.selectedId,
  });

  final TrainingStep step;
  final String backgroundType;
  final String? selectedId;

  @override
  void paint(Canvas canvas, Size size) {
    // Draw everything in the 600×600 design surface, scaled to fit.
    final scale = size.width / kCanvasSize;
    canvas.save();
    canvas.scale(scale);
    const logical = Size(kCanvasSize, kCanvasSize);

    _drawField(canvas, logical);
    for (final obj in step.objects) {
      _drawObject(canvas, logical, obj, obj.id == selectedId);
    }
    canvas.restore();
  }

  // ── Field background ──────────────────────────────────────────────────────

  void _drawField(Canvas canvas, Size size) {
    final grassPaint = Paint()..color = const Color(0xFF2D7A2D);
    canvas.drawRect(Offset.zero & size, grassPaint);

    // Mowing-stripe pattern.
    final stripePaint = Paint()..color = const Color(0xFF2A7029);
    for (int i = 0; i < 8; i++) {
      if (i % 2 == 0) {
        final x = i * size.width / 8;
        canvas.drawRect(
          Rect.fromLTWH(x, 0, size.width / 8, size.height),
          stripePaint,
        );
      }
    }

    final linePaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.85)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5;

    final w = size.width;
    final h = size.height;

    switch (backgroundType) {
      case 'wide_full':
      case 'wide_full_corridor':
      case 'tall_full':
      case 'tall_full_corridor':
        _drawFullField(canvas, w, h, linePaint);
        break;
      case 'half_north':
      case 'quarter_north':
      case 'quarter_north_corridor':
        _drawHalfField(canvas, w, h, linePaint, isNorth: true);
        break;
      case 'half_south':
      case 'quarter_south':
      case 'quarter_south_corridor':
        _drawHalfField(canvas, w, h, linePaint, isNorth: false);
        break;
      case 'square_plain':
      case 'tall_plain':
      case 'wide_plain':
        _drawBox(canvas, w, h, linePaint);
        break;
      default:
        _drawFullField(canvas, w, h, linePaint);
    }
  }

  void _drawFullField(Canvas canvas, double w, double h, Paint p) {
    final pad = w * 0.04;
    canvas.drawRect(Rect.fromLTRB(pad, pad, w - pad, h - pad), p);
    canvas.drawLine(Offset(w / 2, pad), Offset(w / 2, h - pad), p);
    canvas.drawCircle(Offset(w / 2, h / 2), w * 0.12, p);
    canvas.drawCircle(Offset(w / 2, h / 2), 4, Paint()..color = Colors.white);
    final paW = w * 0.16;
    final paH = h * 0.36;
    canvas.drawRect(
        Rect.fromLTRB(pad, (h - paH) / 2, pad + paW, (h + paH) / 2), p);
    canvas.drawRect(
        Rect.fromLTRB(w - pad - paW, (h - paH) / 2, w - pad, (h + paH) / 2), p);
  }

  void _drawHalfField(Canvas canvas, double w, double h, Paint p,
      {required bool isNorth}) {
    final pad = w * 0.04;
    canvas.drawRect(Rect.fromLTRB(pad, pad, w - pad, h - pad), p);
    final paW = (w - 2 * pad) * 0.5;
    final paH = h * 0.35;
    final paLeft = pad + (w - 2 * pad - paW) / 2;
    if (isNorth) {
      canvas.drawRect(Rect.fromLTRB(paLeft, pad, paLeft + paW, pad + paH), p);
    } else {
      canvas.drawRect(
          Rect.fromLTRB(paLeft, h - pad - paH, paLeft + paW, h - pad), p);
    }
    canvas.drawLine(Offset(pad, h / 2), Offset(w - pad, h / 2), p);
  }

  void _drawBox(Canvas canvas, double w, double h, Paint p) {
    final pad = w * 0.05;
    canvas.drawRect(Rect.fromLTRB(pad, pad, w - pad, h - pad), p);
  }

  // ── Objects ───────────────────────────────────────────────────────────────

  void _drawObject(
      Canvas canvas, Size size, DrawingObject obj, bool isSelected) {
    if (isSelected) {
      canvas.drawCircle(
        Offset(obj.x, obj.y),
        24,
        Paint()..color = Colors.white.withValues(alpha: 0.25),
      );
      canvas.drawCircle(
        Offset(obj.x, obj.y),
        24,
        Paint()
          ..color = Colors.white
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2,
      );
    }

    switch (obj.type) {
      case DrawingObjectType.player:
        _drawPlayer(canvas, obj);
        break;
      case DrawingObjectType.ball:
        _drawBall(canvas, obj);
        break;
      case DrawingObjectType.cone:
        _drawCone(canvas, obj);
        break;
      case DrawingObjectType.goal:
        _drawGoal(canvas, obj);
        break;
      case DrawingObjectType.circle:
        _drawCircleObj(canvas, obj);
        break;
      case DrawingObjectType.rectangle:
      case DrawingObjectType.zone:
        _drawRectObj(canvas, obj);
        break;
      case DrawingObjectType.arrow:
        _drawArrowObj(canvas, obj);
        break;
      case DrawingObjectType.line:
        _drawLineObj(canvas, obj, dashed: false);
        break;
      case DrawingObjectType.dashedLine:
        _drawLineObj(canvas, obj, dashed: true);
        break;
      case DrawingObjectType.text:
        _drawTextObj(canvas, obj);
        break;
      case DrawingObjectType.ladder:
        _drawLadder(canvas, obj);
        break;
      case DrawingObjectType.hurdle:
        _drawHurdle(canvas, obj);
        break;
      case DrawingObjectType.pole:
        _drawPole(canvas, obj);
        break;
      case DrawingObjectType.mannequin:
        _drawMannequin(canvas, obj);
        break;
      case DrawingObjectType.flag:
        _drawFlag(canvas, obj);
        break;
    }
  }

  void _drawPlayer(Canvas canvas, DrawingObject obj) {
    final color = Color(kPlayerColors[obj.playerColor] ?? 0xFFF97316);
    final r = obj.radius ?? 15.0;

    canvas.drawCircle(
      Offset(obj.x + 1.5, obj.y + 1.5),
      r,
      Paint()..color = Colors.black.withValues(alpha: 0.3),
    );
    canvas.drawCircle(Offset(obj.x, obj.y), r, Paint()..color = color);
    canvas.drawCircle(
      Offset(obj.x, obj.y),
      r,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );

    if (obj.playerNumber != null && obj.playerNumber!.isNotEmpty) {
      _paintText(canvas, obj.playerNumber!, obj.x, obj.y,
          fontSize: r * 0.9, bold: true, center: true);
    }
  }

  void _drawBall(Canvas canvas, DrawingObject obj) {
    final r = obj.radius ?? 10.0;
    canvas.drawCircle(Offset(obj.x, obj.y), r, Paint()..color = Colors.white);
    canvas.drawCircle(
      Offset(obj.x, obj.y),
      r,
      Paint()
        ..color = Colors.black
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1,
    );
    canvas.drawCircle(
        Offset(obj.x, obj.y), r * 0.4, Paint()..color = Colors.black);
  }

  void _drawCone(Canvas canvas, DrawingObject obj) {
    final w = obj.width ?? 20.0;
    final hh = obj.height ?? 25.0;
    final fill = _parseColor(obj.fill, const Color(0xFFF97316));
    final path = Path()
      ..moveTo(obj.x, obj.y)
      ..lineTo(obj.x + w / 2, obj.y - hh)
      ..lineTo(obj.x + w, obj.y)
      ..close();
    canvas.drawPath(path, Paint()..color = fill);
    canvas.drawPath(
      path,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1,
    );
  }

  void _drawGoal(Canvas canvas, DrawingObject obj) {
    final w = obj.width ?? 80.0;
    final hh = obj.height ?? 30.0;
    final rect = Rect.fromLTWH(obj.x, obj.y, w, hh);
    final p = Paint()
      ..color = _parseColor(obj.stroke, Colors.white)
      ..style = PaintingStyle.stroke
      ..strokeWidth = obj.strokeWidth == 2 ? 3 : obj.strokeWidth;
    canvas.drawRRect(
        RRect.fromRectAndRadius(rect, const Radius.circular(2)), p);
    final netP = Paint()
      ..color = Colors.white.withValues(alpha: 0.3)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 0.5;
    for (double x = obj.x + 10; x < obj.x + w; x += 10) {
      canvas.drawLine(Offset(x, obj.y), Offset(x, obj.y + hh), netP);
    }
    for (double y = obj.y + 8; y < obj.y + hh; y += 8) {
      canvas.drawLine(Offset(obj.x, y), Offset(obj.x + w, y), netP);
    }
  }

  void _drawCircleObj(Canvas canvas, DrawingObject obj) {
    final r = obj.radius ?? 30.0;
    final stroke = _parseColor(obj.stroke, Colors.white);
    if (obj.fill != null && obj.fill!.isNotEmpty) {
      canvas.drawCircle(Offset(obj.x, obj.y), r,
          Paint()..color = _parseColor(obj.fill, Colors.transparent));
    }
    canvas.drawCircle(
      Offset(obj.x, obj.y),
      r,
      Paint()
        ..color = stroke
        ..style = PaintingStyle.stroke
        ..strokeWidth = obj.strokeWidth,
    );
  }

  void _drawRectObj(Canvas canvas, DrawingObject obj) {
    final w = obj.width ?? 60.0;
    final hh = obj.height ?? 40.0;
    final rect = Rect.fromLTWH(obj.x, obj.y, w, hh);
    final radius = obj.type == DrawingObjectType.zone
        ? const Radius.circular(4)
        : Radius.zero;
    final rrect = RRect.fromRectAndRadius(rect, radius);
    if (obj.fill != null && obj.fill!.isNotEmpty) {
      canvas.drawRRect(
          rrect, Paint()..color = _parseColor(obj.fill, Colors.transparent));
    }
    canvas.drawRRect(
      rrect,
      Paint()
        ..color = _parseColor(obj.stroke, Colors.white)
        ..style = PaintingStyle.stroke
        ..strokeWidth = obj.strokeWidth,
    );
  }

  /// Resolves polyline points (relative to the object origin) into absolute
  /// canvas offsets, exactly like Konva does for Line/Arrow.
  List<Offset> _resolvePoints(DrawingObject obj) {
    final pts = (obj.points != null && obj.points!.length >= 4)
        ? obj.points!
        : const [0.0, 0.0, 50.0, 50.0];
    final out = <Offset>[];
    for (int i = 0; i + 1 < pts.length; i += 2) {
      out.add(Offset(obj.x + pts[i], obj.y + pts[i + 1]));
    }
    return out;
  }

  void _drawLineObj(Canvas canvas, DrawingObject obj, {required bool dashed}) {
    final pts = _resolvePoints(obj);
    final paint = Paint()
      ..color = _parseColor(obj.stroke, Colors.white)
      ..strokeWidth = obj.strokeWidth == 2 ? 3 : obj.strokeWidth
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;
    for (int i = 0; i + 1 < pts.length; i++) {
      if (dashed) {
        _drawDashedSegment(canvas, pts[i], pts[i + 1], paint);
      } else {
        canvas.drawLine(pts[i], pts[i + 1], paint);
      }
    }
  }

  void _drawArrowObj(Canvas canvas, DrawingObject obj) {
    final pts = _resolvePoints(obj);
    final paint = Paint()
      ..color = _parseColor(obj.stroke, Colors.white)
      ..strokeWidth = obj.strokeWidth == 2 ? 3 : obj.strokeWidth
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;
    for (int i = 0; i + 1 < pts.length; i++) {
      canvas.drawLine(pts[i], pts[i + 1], paint);
    }
    // Arrowhead on the final segment.
    final start = pts[pts.length - 2];
    final end = pts[pts.length - 1];
    final angle = math.atan2(end.dy - start.dy, end.dx - start.dx);
    const len = 12.0;
    const spread = 0.45;
    final p1 = Offset(end.dx - len * math.cos(angle - spread),
        end.dy - len * math.sin(angle - spread));
    final p2 = Offset(end.dx - len * math.cos(angle + spread),
        end.dy - len * math.sin(angle + spread));
    final head = Path()
      ..moveTo(end.dx, end.dy)
      ..lineTo(p1.dx, p1.dy)
      ..lineTo(p2.dx, p2.dy)
      ..close();
    canvas.drawPath(head, Paint()..color = _parseColor(obj.stroke, Colors.white));
  }

  void _drawDashedSegment(Canvas canvas, Offset a, Offset b, Paint paint) {
    const dashLen = 10.0;
    const gapLen = 5.0;
    final dx = b.dx - a.dx;
    final dy = b.dy - a.dy;
    final total = math.sqrt(dx * dx + dy * dy);
    if (total == 0) return;
    final ux = dx / total;
    final uy = dy / total;
    double dist = 0;
    bool drawing = true;
    while (dist < total) {
      final segLen = drawing
          ? math.min(dashLen, total - dist)
          : math.min(gapLen, total - dist);
      if (drawing) {
        canvas.drawLine(
          Offset(a.dx + ux * dist, a.dy + uy * dist),
          Offset(a.dx + ux * (dist + segLen), a.dy + uy * (dist + segLen)),
          paint,
        );
      }
      dist += segLen;
      drawing = !drawing;
    }
  }

  void _drawTextObj(Canvas canvas, DrawingObject obj) {
    final label = obj.text ?? '';
    if (label.isEmpty) return;
    _paintText(canvas, label, obj.x, obj.y,
        fontSize: obj.fontSize ?? 16,
        bold: true,
        center: false,
        color: _parseColor(obj.fill, Colors.white));
  }

  void _drawLadder(Canvas canvas, DrawingObject obj) {
    final w = obj.width ?? 40.0;
    final hh = obj.height ?? 100.0;
    final p = Paint()
      ..color = _parseColor(obj.stroke, const Color(0xFFEAB308))
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;
    canvas.drawRect(Rect.fromLTWH(obj.x, obj.y, w, hh), p);
    for (int i = 0; i < 5; i++) {
      final y = obj.y + (i + 1) * 16;
      if (y >= obj.y + hh) break;
      canvas.drawLine(Offset(obj.x, y), Offset(obj.x + w, y), p);
    }
  }

  void _drawHurdle(Canvas canvas, DrawingObject obj) {
    final w = obj.width ?? 50.0;
    final hh = obj.height ?? 20.0;
    final rect = Rect.fromLTWH(obj.x, obj.y, w, hh);
    canvas.drawRRect(
        RRect.fromRectAndRadius(rect, const Radius.circular(2)),
        Paint()..color = _parseColor(obj.fill, const Color(0xFFF97316)));
    canvas.drawRRect(
      RRect.fromRectAndRadius(rect, const Radius.circular(2)),
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1,
    );
  }

  void _drawPole(Canvas canvas, DrawingObject obj) {
    final w = obj.width ?? 6.0;
    final hh = obj.height ?? 60.0;
    final rect = Rect.fromLTWH(obj.x, obj.y, w, hh);
    canvas.drawRRect(
        RRect.fromRectAndRadius(rect, const Radius.circular(3)),
        Paint()..color = _parseColor(obj.fill, const Color(0xFFF97316)));
  }

  void _drawMannequin(Canvas canvas, DrawingObject obj) {
    final w = obj.width ?? 30.0;
    final fill = _parseColor(obj.fill, const Color(0xFF3B82F6));
    // Head.
    canvas.drawCircle(Offset(obj.x, obj.y - 20), 10, Paint()..color = fill);
    // Body.
    final bodyH = (obj.height ?? 50.0) - 20;
    final rect = Rect.fromLTWH(obj.x - w / 2, obj.y - 10, w, bodyH);
    canvas.drawRRect(
        RRect.fromRectAndRadius(rect, const Radius.circular(5)),
        Paint()..color = fill);
  }

  void _drawFlag(Canvas canvas, DrawingObject obj) {
    final hh = obj.height ?? 40.0;
    final w = obj.width ?? 20.0;
    canvas.drawLine(
      Offset(obj.x, obj.y),
      Offset(obj.x, obj.y + hh),
      Paint()
        ..color = const Color(0xFF333333)
        ..strokeWidth = 3,
    );
    final path = Path()
      ..moveTo(obj.x, obj.y)
      ..lineTo(obj.x + w, obj.y + 8)
      ..lineTo(obj.x, obj.y + 16)
      ..close();
    canvas.drawPath(
        path, Paint()..color = _parseColor(obj.fill, const Color(0xFFEF4444)));
  }

  void _paintText(Canvas canvas, String text, double x, double y,
      {required double fontSize,
      bool bold = false,
      bool center = false,
      Color color = Colors.white}) {
    final tp = TextPainter(
      text: TextSpan(
        text: text,
        style: TextStyle(
          color: color,
          fontSize: fontSize,
          fontWeight: bold ? FontWeight.w800 : FontWeight.w400,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    final offset = center
        ? Offset(x - tp.width / 2, y - tp.height / 2)
        : Offset(x, y);
    tp.paint(canvas, offset);
  }

  @override
  bool shouldRepaint(covariant _CanvasPainter old) =>
      old.step != step ||
      old.backgroundType != backgroundType ||
      old.selectedId != selectedId;
}
