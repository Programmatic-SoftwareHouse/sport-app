import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/features/clubs/models/club_lobby_models.dart';

// ─── Mutable editor state (owns its controllers) ────────────────────────────────

int _seq = 0;
String _uid() => 'c${_seq++}_${DateTime.now().microsecondsSinceEpoch}';

class _OptState {
  _OptState({String value = '', String label = '', String order = ''})
      : valueC = TextEditingController(text: value),
        labelC = TextEditingController(text: label),
        orderC = TextEditingController(text: order);

  final String clientId = _uid();
  final TextEditingController valueC;
  final TextEditingController labelC;
  final TextEditingController orderC;

  void dispose() {
    valueC.dispose();
    labelC.dispose();
    orderC.dispose();
  }
}

class _QState {
  _QState({
    String title = '',
    String description = '',
    String order = '',
    this.questionType = 'ShortAnswer',
    this.isRequired = false,
    List<_OptState>? options,
  })  : titleC = TextEditingController(text: title),
        descC = TextEditingController(text: description),
        orderC = TextEditingController(text: order),
        options = options ?? [];

  final String clientId = _uid();
  final TextEditingController titleC;
  final TextEditingController descC;
  final TextEditingController orderC;
  String questionType;
  bool isRequired;
  final List<_OptState> options;

  void dispose() {
    titleC.dispose();
    descC.dispose();
    orderC.dispose();
    for (final o in options) {
      o.dispose();
    }
  }
}

class _SecState {
  _SecState({
    String title = '',
    String description = '',
    String order = '',
    List<String>? userFields,
    List<_QState>? questions,
  })  : titleC = TextEditingController(text: title),
        descC = TextEditingController(text: description),
        orderC = TextEditingController(text: order),
        userFields = userFields ?? [],
        questions = questions ?? [];

  final String clientId = _uid();
  final TextEditingController titleC;
  final TextEditingController descC;
  final TextEditingController orderC;
  final List<String> userFields;
  final List<_QState> questions;

  void dispose() {
    titleC.dispose();
    descC.dispose();
    orderC.dispose();
    for (final q in questions) {
      q.dispose();
    }
  }
}

// ─── Page ───────────────────────────────────────────────────────────────────────

class ClubLobbyFormPage extends ConsumerStatefulWidget {
  const ClubLobbyFormPage({super.key, this.formId});
  final String? formId;

  bool get isEditing => formId != null;

  @override
  ConsumerState<ClubLobbyFormPage> createState() => _ClubLobbyFormPageState();
}

class _ClubLobbyFormPageState extends ConsumerState<ClubLobbyFormPage> {
  final _titleC = TextEditingController();
  final _categoryC = TextEditingController();
  final _descC = TextEditingController();
  final _imageUrlC = TextEditingController();
  final _orderC = TextEditingController();
  bool _isPublished = false;
  final List<_SecState> _sections = [];

  bool _loading = false;
  bool _saving = false;
  String? _loadError;

  @override
  void initState() {
    super.initState();
    if (widget.isEditing) _loadForm();
  }

  @override
  void dispose() {
    _titleC.dispose();
    _categoryC.dispose();
    _descC.dispose();
    _imageUrlC.dispose();
    _orderC.dispose();
    for (final s in _sections) {
      s.dispose();
    }
    super.dispose();
  }

  String? get _clubId => ref.read(sessionProvider).selectedClubId;

  Future<void> _loadForm() async {
    final clubId = _clubId;
    if (clubId == null) return;
    setState(() {
      _loading = true;
      _loadError = null;
    });
    try {
      final form = await ClubLobbyService.getFormById(clubId, widget.formId!);
      if (form == null) throw Exception('Form not found');
      _populate(form);
    } catch (_) {
      if (mounted) setState(() => _loadError = 'Could not load this form.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _populate(LobbyForm form) {
    _titleC.text = form.title ?? '';
    _categoryC.text = form.category ?? '';
    _descC.text = form.description ?? '';
    _imageUrlC.text = form.imageUrl ?? '';
    _orderC.text = form.displayOrder?.toString() ?? '';
    _isPublished = form.isPublished ?? false;
    for (final s in _sections) {
      s.dispose();
    }
    _sections
      ..clear()
      ..addAll(form.sections.map((sec) => _SecState(
            title: sec.title ?? '',
            description: sec.description ?? '',
            order: sec.displayOrder?.toString() ?? '',
            userFields: [...sec.userFields],
            questions: sec.questions
                .map((q) => _QState(
                      title: q.title ?? '',
                      description: q.description ?? '',
                      order: q.displayOrder?.toString() ?? '',
                      questionType: kQuestionTypes.contains(q.questionType)
                          ? q.questionType!
                          : 'ShortAnswer',
                      isRequired: q.isRequired ?? false,
                      options: q.options
                          .map((o) => _OptState(
                                value: o.value ?? '',
                                label: o.label ?? '',
                                order: o.displayOrder?.toString() ?? '',
                              ))
                          .toList(),
                    ))
                .toList(),
          )));
  }

  // ─── Payload ──────────────────────────────────────────────────────────────────

  String? _trimOrNull(String s) {
    final t = s.trim();
    return t.isEmpty ? null : t;
  }

  int? _parseOrder(String s) => int.tryParse(s.trim());

  Map<String, dynamic> _buildPayload() => {
        'title': _trimOrNull(_titleC.text),
        'category': _trimOrNull(_categoryC.text),
        'description': _trimOrNull(_descC.text),
        'imageUrl': _trimOrNull(_imageUrlC.text),
        'isPublished': _isPublished,
        'displayOrder': _parseOrder(_orderC.text),
        'sections': _sections
            .map((s) => {
                  'title': _trimOrNull(s.titleC.text),
                  'description': _trimOrNull(s.descC.text),
                  'displayOrder': _parseOrder(s.orderC.text),
                  'userFields': s.userFields,
                  'questions': s.questions
                      .map((q) => {
                            'title': _trimOrNull(q.titleC.text),
                            'description': _trimOrNull(q.descC.text),
                            'isRequired': q.isRequired,
                            'questionType': q.questionType,
                            'displayOrder': _parseOrder(q.orderC.text),
                            'options': isChoiceType(q.questionType)
                                ? q.options
                                    .map((o) => {
                                          'value': _trimOrNull(o.valueC.text),
                                          'label': _trimOrNull(o.labelC.text),
                                          'displayOrder':
                                              _parseOrder(o.orderC.text),
                                        })
                                    .toList()
                                : <Map<String, dynamic>>[],
                          })
                      .toList(),
                })
            .toList(),
      };

  Future<void> _save() async {
    final clubId = _clubId;
    if (clubId == null) return;
    if (_titleC.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Form title is required')),
      );
      return;
    }
    setState(() => _saving = true);
    try {
      final payload = _buildPayload();
      if (widget.isEditing) {
        await ClubLobbyService.updateForm(clubId, widget.formId!, payload);
      } else {
        await ClubLobbyService.createForm(clubId, payload);
      }
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text(
                  widget.isEditing ? 'Changes saved' : 'Form created')),
        );
        context.pop(true);
      }
    } catch (e) {
      if (mounted) {
        final fallback = widget.isEditing
            ? 'Failed to save changes'
            : 'Failed to create form';
        final message =
            e is DioException ? getErrorMessage(e, fallback) : fallback;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(message)),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  // ─── Build ──────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
        title: Text(widget.isEditing ? 'Edit form' : 'New form'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 8),
            child: TextButton(
              onPressed: () => setState(() => _isPublished = !_isPublished),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    _isPublished ? Icons.check_circle : Icons.circle_outlined,
                    size: 16,
                    color: _isPublished
                        ? const Color(0xFF2E7D32)
                        : kTextSecondary,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    _isPublished ? 'Published' : 'Draft',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: _isPublished
                          ? const Color(0xFF2E7D32)
                          : kTextSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
      body: _loading
          ? const Center(
              child: CircularProgressIndicator(color: kPrimary))
          : _loadError != null
              ? _buildError()
              : _buildForm(),
      bottomNavigationBar: _loading || _loadError != null
          ? null
          : SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                child: ElevatedButton.icon(
                  onPressed: _saving ? null : _save,
                  icon: _saving
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(
                              strokeWidth: 2,
                              valueColor:
                                  AlwaysStoppedAnimation(Colors.white)),
                        )
                      : const Icon(Icons.check, size: 18),
                  label: Text(
                      widget.isEditing ? 'Save changes' : 'Create form'),
                  style: ElevatedButton.styleFrom(
                    minimumSize: const Size.fromHeight(48),
                  ),
                ),
              ),
            ),
    );
  }

  Widget _buildError() => Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.error_outline, size: 48, color: kSecondary),
              const SizedBox(height: 16),
              Text(_loadError!,
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: kTextSecondary)),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: _loadForm,
                icon: const Icon(Icons.refresh, size: 16),
                label: const Text('Retry'),
              ),
            ],
          ),
        ),
      );

  Widget _buildForm() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
      children: [
        _settingsCard(),
        const SizedBox(height: 16),
        Row(
          children: [
            const Text('Sections',
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
            const SizedBox(width: 6),
            Text('(${_sections.length})',
                style: const TextStyle(color: kTextSecondary)),
            const Spacer(),
            OutlinedButton.icon(
              onPressed: () =>
                  setState(() => _sections.add(_SecState())),
              icon: const Icon(Icons.add, size: 16),
              label: const Text('Add section'),
              style: OutlinedButton.styleFrom(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (_sections.isEmpty)
          Container(
            padding: const EdgeInsets.symmetric(vertical: 36, horizontal: 16),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                  color: kBorder, style: BorderStyle.solid, width: 1.5),
            ),
            child: Column(
              children: [
                const Text('No sections yet',
                    style: TextStyle(
                        fontWeight: FontWeight.w600, color: kTextPrimary)),
                const SizedBox(height: 4),
                const Text('Sections group your questions.',
                    style: TextStyle(fontSize: 13, color: kTextSecondary)),
                const SizedBox(height: 14),
                ElevatedButton.icon(
                  onPressed: () =>
                      setState(() => _sections.add(_SecState())),
                  icon: const Icon(Icons.add, size: 18),
                  label: const Text('Add first section'),
                ),
              ],
            ),
          )
        else
          ..._sections.asMap().entries.map((e) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: _SectionEditor(
                  key: ValueKey(e.value.clientId),
                  section: e.value,
                  index: e.key,
                  onChanged: () => setState(() {}),
                  onRemove: () => setState(() {
                    final s = _sections.removeAt(e.key);
                    s.dispose();
                  }),
                ),
              )),
      ],
    );
  }

  Widget _settingsCard() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: kBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Form settings',
              style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.2,
                  color: kTextSecondary)),
          const SizedBox(height: 14),
          _field('Title *', _titleC, 'e.g. Summer Camp Sign-up'),
          const SizedBox(height: 12),
          _field('Category', _categoryC, 'e.g. Youth Programs'),
          const SizedBox(height: 12),
          _field('Description', _descC, 'What is this form for?', maxLines: 3),
          const SizedBox(height: 12),
          _field('Image URL', _imageUrlC, 'https://…'),
          const SizedBox(height: 12),
          _field('Display order', _orderC, 'e.g. 1',
              keyboardType: TextInputType.number),
        ],
      ),
    );
  }

  Widget _field(String label, TextEditingController controller, String hint,
      {int maxLines = 1, TextInputType? keyboardType}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label,
            style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: kTextSecondary)),
        const SizedBox(height: 6),
        TextField(
          controller: controller,
          maxLines: maxLines,
          keyboardType: keyboardType,
          decoration: InputDecoration(hintText: hint),
        ),
      ],
    );
  }
}

// ─── Section editor ─────────────────────────────────────────────────────────────

class _SectionEditor extends StatefulWidget {
  const _SectionEditor({
    super.key,
    required this.section,
    required this.index,
    required this.onChanged,
    required this.onRemove,
  });

  final _SecState section;
  final int index;
  final VoidCallback onChanged;
  final VoidCallback onRemove;

  @override
  State<_SectionEditor> createState() => _SectionEditorState();
}

class _SectionEditorState extends State<_SectionEditor> {
  bool _open = true;

  @override
  Widget build(BuildContext context) {
    final s = widget.section;
    return Container(
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: kBorder),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          InkWell(
            onTap: () => setState(() => _open = !_open),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(14, 12, 8, 12),
              child: Row(
                children: [
                  Container(
                    width: 24,
                    height: 24,
                    alignment: Alignment.center,
                    decoration: const BoxDecoration(
                        color: kPrimary, shape: BoxShape.circle),
                    child: Text('${widget.index + 1}',
                        style: const TextStyle(
                            color: Colors.white,
                            fontSize: 12,
                            fontWeight: FontWeight.w700)),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      s.titleC.text.trim().isEmpty
                          ? 'Section ${widget.index + 1}'
                          : s.titleC.text.trim(),
                      style: const TextStyle(
                          fontWeight: FontWeight.w600, color: kTextPrimary),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  if (s.userFields.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: Text('${s.userFields.length} field${s.userFields.length != 1 ? "s" : ""}',
                          style: const TextStyle(
                              fontSize: 12, color: kTextSecondary)),
                    ),
                  if (s.questions.isNotEmpty)
                    Text('${s.questions.length} Q',
                        style: const TextStyle(
                            fontSize: 12, color: kTextSecondary)),
                  IconButton(
                    icon: Icon(_open ? Icons.expand_less : Icons.expand_more,
                        color: kTextSecondary),
                    onPressed: () => setState(() => _open = !_open),
                  ),
                  IconButton(
                    icon: const Icon(Icons.delete_outline,
                        size: 20, color: Colors.red),
                    onPressed: widget.onRemove,
                  ),
                ],
              ),
            ),
          ),
          if (_open) ...[
            const Divider(height: 1, color: kBorder),
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        flex: 2,
                        child: _miniField('Title', s.titleC,
                            'e.g. Personal Info',
                            onChanged: () => setState(() {})),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _miniField('Order', s.orderC, '1',
                            keyboardType: TextInputType.number),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  _miniField('Description', s.descC,
                      'Optional instructions…',
                      maxLines: 2),
                  const SizedBox(height: 14),
                  const Text('User profile fields',
                      style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: kTextSecondary)),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: kUserFieldKeys.map((key) {
                      final checked = s.userFields.contains(key);
                      return GestureDetector(
                        onTap: () => setState(() {
                          if (checked) {
                            s.userFields.remove(key);
                          } else {
                            s.userFields.add(key);
                          }
                        }),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 10, vertical: 6),
                          decoration: BoxDecoration(
                            color: checked ? kPrimary : kSurface,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(
                                color: checked ? kPrimary : kBorder),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              if (checked)
                                const Padding(
                                  padding: EdgeInsets.only(right: 4),
                                  child: Icon(Icons.check,
                                      size: 12, color: Colors.white),
                                ),
                              Text(
                                kUserFieldLabels[key] ?? key,
                                style: TextStyle(
                                  fontSize: 12,
                                  color:
                                      checked ? Colors.white : kTextSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Text('Questions (${s.questions.length})',
                          style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: kTextSecondary)),
                      const Spacer(),
                      OutlinedButton.icon(
                        onPressed: () =>
                            setState(() => s.questions.add(_QState())),
                        icon: const Icon(Icons.add, size: 14),
                        label: const Text('Add question'),
                        style: OutlinedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 10, vertical: 6),
                          textStyle: const TextStyle(fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  if (s.questions.isEmpty)
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: kBorder),
                      ),
                      child: const Text('No questions in this section yet.',
                          style: TextStyle(
                              fontSize: 13, color: kTextSecondary)),
                    )
                  else
                    ...s.questions.asMap().entries.map((e) => Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: _QuestionEditor(
                            key: ValueKey(e.value.clientId),
                            question: e.value,
                            index: e.key,
                            onRemove: () => setState(() {
                              final q = s.questions.removeAt(e.key);
                              q.dispose();
                            }),
                          ),
                        )),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

// ─── Question editor ────────────────────────────────────────────────────────────

class _QuestionEditor extends StatefulWidget {
  const _QuestionEditor({
    super.key,
    required this.question,
    required this.index,
    required this.onRemove,
  });

  final _QState question;
  final int index;
  final VoidCallback onRemove;

  @override
  State<_QuestionEditor> createState() => _QuestionEditorState();
}

class _QuestionEditorState extends State<_QuestionEditor> {
  @override
  Widget build(BuildContext context) {
    final q = widget.question;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: kSurface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: kBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 20,
                height: 20,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                    color: kBorder,
                    borderRadius: BorderRadius.circular(10)),
                child: Text('${widget.index + 1}',
                    style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w700,
                        color: kTextPrimary)),
              ),
              const SizedBox(width: 8),
              Text(kQuestionTypeLabels[q.questionType] ?? q.questionType,
                  style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: kTextSecondary)),
              const Spacer(),
              IconButton(
                visualDensity: VisualDensity.compact,
                icon: const Icon(Icons.delete_outline,
                    size: 18, color: Colors.red),
                onPressed: widget.onRemove,
              ),
            ],
          ),
          const SizedBox(height: 8),
          _miniField('Question text', q.titleC,
              'e.g. What is your full name?'),
          const SizedBox(height: 8),
          _miniField('Help text', q.descC, 'Optional instructions…'),
          const SizedBox(height: 10),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Answer type',
                        style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            color: kTextSecondary)),
                    const SizedBox(height: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      decoration: BoxDecoration(
                        color: kCard,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: kBorder),
                      ),
                      child: DropdownButtonHideUnderline(
                        child: DropdownButton<String>(
                          isExpanded: true,
                          value: q.questionType,
                          items: kQuestionTypes
                              .map((t) => DropdownMenuItem(
                                    value: t,
                                    child: Text(
                                        kQuestionTypeLabels[t] ?? t,
                                        style: const TextStyle(fontSize: 13)),
                                  ))
                              .toList(),
                          onChanged: (v) {
                            if (v == null) return;
                            setState(() {
                              q.questionType = v;
                              if (!isChoiceType(v)) {
                                for (final o in q.options) {
                                  o.dispose();
                                }
                                q.options.clear();
                              }
                            });
                          },
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              GestureDetector(
                onTap: () => setState(() => q.isRequired = !q.isRequired),
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                  decoration: BoxDecoration(
                    color: kCard,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: kBorder),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        q.isRequired
                            ? Icons.check_box
                            : Icons.check_box_outline_blank,
                        size: 18,
                        color: q.isRequired ? kPrimary : kTextSecondary,
                      ),
                      const SizedBox(width: 6),
                      const Text('Required',
                          style: TextStyle(
                              fontSize: 12, color: kTextSecondary)),
                    ],
                  ),
                ),
              ),
            ],
          ),
          if (isChoiceType(q.questionType)) ...[
            const SizedBox(height: 12),
            _OptionsEditor(question: q),
          ],
        ],
      ),
    );
  }
}

// ─── Options editor ─────────────────────────────────────────────────────────────

class _OptionsEditor extends StatefulWidget {
  const _OptionsEditor({required this.question});
  final _QState question;

  @override
  State<_OptionsEditor> createState() => _OptionsEditorState();
}

class _OptionsEditorState extends State<_OptionsEditor> {
  @override
  Widget build(BuildContext context) {
    final q = widget.question;
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: kBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Text('ANSWER OPTIONS',
                  style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.8,
                      color: kTextSecondary)),
              const Spacer(),
              OutlinedButton.icon(
                onPressed: () => setState(() => q.options.add(_OptState())),
                icon: const Icon(Icons.add, size: 13),
                label: const Text('Add'),
                style: OutlinedButton.styleFrom(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  textStyle: const TextStyle(fontSize: 12),
                ),
              ),
            ],
          ),
          if (q.options.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 6),
              child: Text('No options yet — add some above.',
                  style: TextStyle(fontSize: 12, color: kTextSecondary)),
            )
          else
            ...q.options.asMap().entries.map((e) {
              final o = e.value;
              return Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: o.valueC,
                        decoration: _optDecoration('Value'),
                        style: const TextStyle(fontSize: 13),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      flex: 2,
                      child: TextField(
                        controller: o.labelC,
                        decoration: _optDecoration('Label'),
                        style: const TextStyle(fontSize: 13),
                      ),
                    ),
                    const SizedBox(width: 6),
                    SizedBox(
                      width: 44,
                      child: TextField(
                        controller: o.orderC,
                        keyboardType: TextInputType.number,
                        decoration: _optDecoration('#'),
                        style: const TextStyle(fontSize: 13),
                      ),
                    ),
                    IconButton(
                      visualDensity: VisualDensity.compact,
                      icon: const Icon(Icons.close,
                          size: 16, color: Colors.red),
                      onPressed: () => setState(() {
                        final removed = q.options.removeAt(e.key);
                        removed.dispose();
                      }),
                    ),
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }

  InputDecoration _optDecoration(String hint) => InputDecoration(
        hintText: hint,
        isDense: true,
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      );
}

// ─── Shared mini field ──────────────────────────────────────────────────────────

Widget _miniField(String label, TextEditingController controller, String hint,
    {int maxLines = 1, TextInputType? keyboardType, VoidCallback? onChanged}) {
  return Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(label,
          style: const TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: kTextSecondary)),
      const SizedBox(height: 6),
      TextField(
        controller: controller,
        maxLines: maxLines,
        keyboardType: keyboardType,
        onChanged: onChanged == null ? null : (_) => onChanged(),
        decoration: InputDecoration(
          hintText: hint,
          isDense: true,
          contentPadding:
              const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        ),
        style: const TextStyle(fontSize: 14),
      ),
    ],
  );
}
