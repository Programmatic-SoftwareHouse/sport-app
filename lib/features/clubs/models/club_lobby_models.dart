import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';

// ─── Constants (mirrors the web reference) ──────────────────────────────────────

const kQuestionTypes = <String>[
  'ShortAnswer',
  'LongAnswer',
  'Number',
  'Email',
  'PhoneNumber',
  'SingleChoice',
  'MultipleChoice',
  'Date',
  'Country',
];

const kQuestionTypeLabels = <String, String>{
  'ShortAnswer': 'Short answer',
  'LongAnswer': 'Long answer',
  'Number': 'Number',
  'Email': 'Email',
  'PhoneNumber': 'Phone',
  'SingleChoice': 'Single choice',
  'MultipleChoice': 'Multiple choice',
  'Date': 'Date',
  'Country': 'Country',
};

const kUserFieldKeys = <String>[
  'FirstName',
  'LastName',
  'Email',
  'DateOfBirth',
  'PrimaryPhone',
  'SecondaryPhone',
  'Gender',
  'Nationality',
  'Country',
  'City',
  'StateOrRegion',
  'StreetAddress',
  'ZipCode',
  'CompanyName',
  'EmergencyContactNumber',
];

const kUserFieldLabels = <String, String>{
  'FirstName': 'First name',
  'LastName': 'Last name',
  'Email': 'Email',
  'DateOfBirth': 'Date of birth',
  'PrimaryPhone': 'Phone',
  'SecondaryPhone': 'Alt phone',
  'Gender': 'Gender',
  'Nationality': 'Nationality',
  'Country': 'Country',
  'City': 'City',
  'StateOrRegion': 'State / Region',
  'StreetAddress': 'Address',
  'ZipCode': 'ZIP code',
  'CompanyName': 'Company',
  'EmergencyContactNumber': 'Emergency',
};

bool isChoiceType(String type) =>
    type == 'SingleChoice' || type == 'MultipleChoice';

// ─── Immutable parsed models ────────────────────────────────────────────────────

class LobbyOption {
  const LobbyOption({this.id, this.value, this.label, this.displayOrder});
  final String? id;
  final String? value;
  final String? label;
  final int? displayOrder;
}

class LobbyQuestion {
  const LobbyQuestion({
    this.id,
    this.title,
    this.description,
    this.questionType,
    this.isRequired,
    this.displayOrder,
    this.options = const [],
  });
  final String? id;
  final String? title;
  final String? description;
  final String? questionType;
  final bool? isRequired;
  final int? displayOrder;
  final List<LobbyOption> options;
}

class LobbySection {
  const LobbySection({
    this.id,
    this.title,
    this.description,
    this.displayOrder,
    this.userFields = const [],
    this.questions = const [],
  });
  final String? id;
  final String? title;
  final String? description;
  final int? displayOrder;
  final List<String> userFields;
  final List<LobbyQuestion> questions;
}

class LobbyForm {
  const LobbyForm({
    required this.id,
    this.clubId,
    this.title,
    this.category,
    this.description,
    this.imageUrl,
    this.isPublished,
    this.displayOrder,
    this.sections = const [],
    this.createdAt,
    this.updatedAt,
  });

  final String id;
  final String? clubId;
  final String? title;
  final String? category;
  final String? description;
  final String? imageUrl;
  final bool? isPublished;
  final int? displayOrder;
  final List<LobbySection> sections;
  final String? createdAt;
  final String? updatedAt;

  int get questionCount =>
      sections.fold(0, (sum, s) => sum + s.questions.length);
}

// ─── Parsing helpers ────────────────────────────────────────────────────────────

String? _str(dynamic v) => v is String ? v : null;
int? _int(dynamic v) {
  if (v is int) return v;
  if (v is num) return v.toInt();
  return null;
}

bool? _bool(dynamic v) => v is bool ? v : null;

List? _pickArray(dynamic value, List<String> keys) {
  if (value is! Map) return null;
  for (final key in keys) {
    final v = value[key];
    if (v is List) return v;
  }
  return null;
}

LobbyOption? _normalizeOption(dynamic value) {
  if (value is! Map) return null;
  return LobbyOption(
    id: _str(value['id']) ?? _str(value['optionId']),
    value: _str(value['value']),
    label: _str(value['label']),
    displayOrder: _int(value['displayOrder']),
  );
}

LobbyQuestion? _normalizeQuestion(dynamic value) {
  if (value is! Map) return null;
  final rawOptions = _pickArray(value, ['options', 'questionOptions']) ?? const [];
  return LobbyQuestion(
    id: _str(value['id']) ?? _str(value['questionId']),
    title: _str(value['title']),
    description: _str(value['description']),
    questionType: _str(value['questionType']),
    isRequired: _bool(value['isRequired']),
    displayOrder: _int(value['displayOrder']),
    options: rawOptions
        .map(_normalizeOption)
        .whereType<LobbyOption>()
        .toList(),
  );
}

LobbySection? _normalizeSection(dynamic value) {
  if (value is! Map) return null;
  final rawQuestions =
      _pickArray(value, ['questions', 'registrationQuestions']) ?? const [];
  final rawUserFields = _pickArray(value, ['userFields']) ?? const [];
  return LobbySection(
    id: _str(value['id']) ?? _str(value['sectionId']),
    title: _str(value['title']),
    description: _str(value['description']),
    displayOrder: _int(value['displayOrder']),
    userFields: rawUserFields.whereType<String>().toList(),
    questions: rawQuestions
        .map(_normalizeQuestion)
        .whereType<LobbyQuestion>()
        .toList(),
  );
}

LobbyForm? normalizeForm(dynamic value) {
  if (value is! Map) return null;
  final id = _str(value['id']) ??
      _str(value['formId']) ??
      _str(value['registrationFormId']);
  if (id == null) return null;

  final rawSections =
      _pickArray(value, ['sections', 'formSections', 'registrationSections']) ??
          (value['data'] is Map
              ? _pickArray(value['data'],
                  ['sections', 'formSections', 'registrationSections'])
              : null) ??
          const [];

  return LobbyForm(
    id: id,
    clubId: _str(value['clubId']),
    title: _str(value['title']),
    category: _str(value['category']),
    description: _str(value['description']),
    imageUrl: _str(value['imageUrl']),
    isPublished: _bool(value['isPublished']),
    displayOrder: _int(value['displayOrder']),
    sections:
        rawSections.map(_normalizeSection).whereType<LobbySection>().toList(),
    createdAt: _str(value['createdAt']),
    updatedAt: _str(value['updatedAt']),
  );
}

List<LobbyForm> normalizeForms(dynamic value) {
  if (value is List) {
    return value.map(normalizeForm).whereType<LobbyForm>().toList();
  }
  if (value is Map) {
    final nested =
        _pickArray(value, ['items', 'forms', 'records', 'results', 'list', 'data']) ??
            (value['data'] is Map
                ? _pickArray(value['data'],
                    ['items', 'forms', 'records', 'results', 'list'])
                : null);
    if (nested != null) {
      return nested.map(normalizeForm).whereType<LobbyForm>().toList();
    }
  }
  final single = normalizeForm(value);
  return single != null ? [single] : [];
}

dynamic _unwrap(dynamic body) {
  if (body is Map && body.containsKey('data')) return body['data'];
  return body;
}

// ─── Service ────────────────────────────────────────────────────────────────────

class ClubLobbyService {
  const ClubLobbyService._();

  static Future<List<LobbyForm>> getForms(String clubId) async {
    final res = await apiClient.get(Endpoints.clubLobby.forms(clubId));
    return normalizeForms(_unwrap(res.data));
  }

  static Future<LobbyForm?> getFormById(String clubId, String formId) async {
    final res =
        await apiClient.get(Endpoints.clubLobby.formById(clubId, formId));
    return normalizeForm(_unwrap(res.data));
  }

  static Future<void> createForm(
      String clubId, Map<String, dynamic> payload) async {
    await apiClient.post(Endpoints.clubLobby.forms(clubId), data: payload);
  }

  static Future<void> updateForm(
      String clubId, String formId, Map<String, dynamic> payload) async {
    await apiClient.put(Endpoints.clubLobby.formById(clubId, formId),
        data: payload);
  }

  static Future<void> deleteForm(String clubId, String formId) async {
    await apiClient.delete(Endpoints.clubLobby.formById(clubId, formId));
  }
}
