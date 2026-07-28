import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/features/profile/providers/profile_image_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

class ProfileEditPage extends ConsumerStatefulWidget {
  const ProfileEditPage({super.key});

  @override
  ConsumerState<ProfileEditPage> createState() =>
      _ProfileEditPageState();
}

class _ProfileEditPageState
    extends ConsumerState<ProfileEditPage> {
  final _formKey = GlobalKey<FormState>();

  // Account (read-only)
  final _userNameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();

  // Personal
  final _firstNameCtrl = TextEditingController();
  final _lastNameCtrl = TextEditingController();
  final _phoneNumberCtrl = TextEditingController();
  final _genderCtrl = TextEditingController();
  final _nationalityCtrl = TextEditingController();
  final _cellPhoneNumberCtrl = TextEditingController();
  final _cellPhoneNumber2Ctrl = TextEditingController();

  // Address
  final _streetAddressCtrl = TextEditingController();
  final _zipCodeCtrl = TextEditingController();
  final _cityCtrl = TextEditingController();
  final _stateOrRegionCtrl = TextEditingController();
  final _countryCtrl = TextEditingController();

  // Company / tax
  final _companyNameCtrl = TextEditingController();
  final _taxValueCtrl = TextEditingController();
  final _taxIdCtrl = TextEditingController();

  // Other
  final _medicalInformationCtrl = TextEditingController();
  final _emergencyContactNumberCtrl = TextEditingController();

  DateTime? _birthDate;
  bool _isLoading = false;
  bool _isSaving = false;
  String? _error;

  late final List<TextEditingController> _allControllers = [
    _userNameCtrl,
    _emailCtrl,
    _firstNameCtrl,
    _lastNameCtrl,
    _phoneNumberCtrl,
    _genderCtrl,
    _nationalityCtrl,
    _cellPhoneNumberCtrl,
    _cellPhoneNumber2Ctrl,
    _streetAddressCtrl,
    _zipCodeCtrl,
    _cityCtrl,
    _stateOrRegionCtrl,
    _countryCtrl,
    _companyNameCtrl,
    _taxValueCtrl,
    _taxIdCtrl,
    _medicalInformationCtrl,
    _emergencyContactNumberCtrl,
  ];

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    setState(() => _isLoading = true);
    try {
      final res = await apiClient.get(Endpoints.profile.me);
      final data = (res.data is Map
          ? (res.data['data'] ?? res.data)
          : {}) as Map;

      String s(String key, [String? fallbackKey]) {
        final v = data[key]?.toString();
        if (v != null && v.isNotEmpty) return v;
        if (fallbackKey != null) {
          return data[fallbackKey]?.toString() ?? '';
        }
        return '';
      }

      _userNameCtrl.text = s('userName');
      _emailCtrl.text = s('email');
      _firstNameCtrl.text = s('firstName');
      _lastNameCtrl.text = s('lastName');
      _phoneNumberCtrl.text = s('phoneNumber', 'phone');
      _genderCtrl.text = s('gender');
      _nationalityCtrl.text = s('nationality');
      _cellPhoneNumberCtrl.text = s('cellPhoneNumber');
      _cellPhoneNumber2Ctrl.text = s('cellPhoneNumber2');
      _streetAddressCtrl.text = s('streetAddress');
      _zipCodeCtrl.text = s('zipCode');
      _cityCtrl.text = s('city');
      _stateOrRegionCtrl.text = s('stateOrRegion');
      _countryCtrl.text = s('country');
      _companyNameCtrl.text = s('companyName');
      _taxValueCtrl.text = s('taxValue');
      _taxIdCtrl.text = s('taxId');
      _medicalInformationCtrl.text = s('medicalInformation');
      _emergencyContactNumberCtrl.text = s('emergencyContactNumber');

      final birth = data['birthDate']?.toString();
      if (birth != null && birth.isNotEmpty) {
        _birthDate = DateTime.tryParse(birth);
      }
    } catch (e) {
      setState(() => _error = 'Failed to load profile');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _isSaving = true;
      _error = null;
    });
    try {
      String? n(String v) => v.trim().isEmpty ? null : v.trim();

      await apiClient.put(Endpoints.profile.update, data: {
        'userName': n(_userNameCtrl.text),
        'email': n(_emailCtrl.text),
        'phoneNumber': n(_phoneNumberCtrl.text),
        'firstName': n(_firstNameCtrl.text),
        'lastName': n(_lastNameCtrl.text),
        'birthDate': _birthDate?.toUtc().toIso8601String(),
        'gender': n(_genderCtrl.text),
        'nationality': n(_nationalityCtrl.text),
        'cellPhoneNumber': n(_cellPhoneNumberCtrl.text),
        'cellPhoneNumber2': n(_cellPhoneNumber2Ctrl.text),
        'streetAddress': n(_streetAddressCtrl.text),
        'zipCode': n(_zipCodeCtrl.text),
        'city': n(_cityCtrl.text),
        'stateOrRegion': n(_stateOrRegionCtrl.text),
        'country': n(_countryCtrl.text),
        'companyName': n(_companyNameCtrl.text),
        'taxValue': n(_taxValueCtrl.text),
        'taxId': n(_taxIdCtrl.text),
        'medicalInformation': n(_medicalInformationCtrl.text),
        'emergencyContactNumber': n(_emergencyContactNumberCtrl.text),
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Profile updated successfully'),
            backgroundColor: Color(0xFF10B981),
          ),
        );
        context.go('/profile');
      }
    } catch (e) {
      setState(() => _error = 'Failed to update profile');
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  Future<void> _pickBirthDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _birthDate ?? DateTime(now.year - 18, now.month, now.day),
      firstDate: DateTime(1900),
      lastDate: now,
    );
    if (picked != null) {
      setState(() => _birthDate = picked);
    }
  }

  Future<void> _showImageSourceSheet() async {
    final notifier = ref.read(profileImageProvider.notifier);
    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: kCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const SizedBox(height: 8),
              Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: kBorder,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              ListTile(
                leading: const Icon(Icons.photo_camera_outlined,
                    color: kPrimary),
                title: const Text('Take a photo'),
                onTap: () async {
                  Navigator.of(ctx).pop();
                  await _runImagePick(notifier.pickFromCamera);
                },
              ),
              ListTile(
                leading: const Icon(Icons.photo_library_outlined,
                    color: kPrimary),
                title: const Text('Choose from gallery'),
                onTap: () async {
                  Navigator.of(ctx).pop();
                  await _runImagePick(notifier.pickFromGallery);
                },
              ),
              if (ref.read(profileImageProvider) != null)
                ListTile(
                  leading:
                      const Icon(Icons.delete_outline, color: kSecondary),
                  title: const Text('Remove photo',
                      style: TextStyle(color: kSecondary)),
                  onTap: () async {
                    Navigator.of(ctx).pop();
                    await notifier.clear();
                  },
                ),
              const SizedBox(height: 8),
            ],
          ),
        );
      },
    );
  }

  Future<void> _runImagePick(Future<void> Function() action) async {
    try {
      await action();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not pick image')),
        );
      }
    }
  }

  @override
  void dispose() {
    for (final c in _allControllers) {
      c.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final localImage = ref.watch(profileImageProvider);

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        title: const Text('Edit Profile'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.go('/profile'),
        ),
        actions: [
          TextButton(
            onPressed: _isSaving ? null : _save,
            child: _isSaving
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: kPrimary,
                    ),
                  )
                : const Text(
                    'Save',
                    style: TextStyle(
                      color: kPrimary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
          ),
        ],
      ),
      body: _isLoading
          ? const LoadingWidget()
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (_error != null)
                      Container(
                        margin: const EdgeInsets.only(bottom: 16),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: kSecondary.withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(_error!,
                            style:
                                const TextStyle(color: kSecondary)),
                      ),

                    _buildAvatarPicker(localImage),
                    const SizedBox(height: 24),

                    _buildSection(
                      title: 'Account',
                      children: [
                        _buildField(
                          label: 'Username',
                          controller: _userNameCtrl,
                          icon: Icons.alternate_email,
                          hint: 'Username',
                          enabled: false,
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Email',
                          controller: _emailCtrl,
                          icon: Icons.email_outlined,
                          hint: 'Email address',
                          enabled: false,
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    _buildSection(
                      title: 'Personal Information',
                      children: [
                        _buildField(
                          label: 'First Name',
                          controller: _firstNameCtrl,
                          icon: Icons.person_outline,
                          hint: 'First name',
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Last Name',
                          controller: _lastNameCtrl,
                          icon: Icons.person_outline,
                          hint: 'Last name',
                        ),
                        const Divider(height: 24),
                        _buildDateField(),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Gender',
                          controller: _genderCtrl,
                          icon: Icons.wc_outlined,
                          hint: 'Gender',
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Nationality',
                          controller: _nationalityCtrl,
                          icon: Icons.flag_outlined,
                          hint: 'Nationality',
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    _buildSection(
                      title: 'Contact',
                      children: [
                        _buildField(
                          label: 'Phone Number',
                          controller: _phoneNumberCtrl,
                          icon: Icons.phone_outlined,
                          hint: 'Phone number',
                          keyboardType: TextInputType.phone,
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Cell Phone Number',
                          controller: _cellPhoneNumberCtrl,
                          icon: Icons.smartphone_outlined,
                          hint: 'Cell phone number',
                          keyboardType: TextInputType.phone,
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Cell Phone Number 2',
                          controller: _cellPhoneNumber2Ctrl,
                          icon: Icons.smartphone_outlined,
                          hint: 'Secondary cell phone number',
                          keyboardType: TextInputType.phone,
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Emergency Contact Number',
                          controller: _emergencyContactNumberCtrl,
                          icon: Icons.contact_phone_outlined,
                          hint: 'Emergency contact number',
                          keyboardType: TextInputType.phone,
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    _buildSection(
                      title: 'Address',
                      children: [
                        _buildField(
                          label: 'Street Address',
                          controller: _streetAddressCtrl,
                          icon: Icons.home_outlined,
                          hint: 'Street address',
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Zip Code',
                          controller: _zipCodeCtrl,
                          icon: Icons.markunread_mailbox_outlined,
                          hint: 'Zip code',
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'City',
                          controller: _cityCtrl,
                          icon: Icons.location_city_outlined,
                          hint: 'City',
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'State / Region',
                          controller: _stateOrRegionCtrl,
                          icon: Icons.map_outlined,
                          hint: 'State or region',
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Country',
                          controller: _countryCtrl,
                          icon: Icons.public_outlined,
                          hint: 'Country',
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    _buildSection(
                      title: 'Company & Tax',
                      children: [
                        _buildField(
                          label: 'Company Name',
                          controller: _companyNameCtrl,
                          icon: Icons.business_outlined,
                          hint: 'Company name',
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Tax Value',
                          controller: _taxValueCtrl,
                          icon: Icons.receipt_long_outlined,
                          hint: 'Tax value',
                        ),
                        const Divider(height: 24),
                        _buildField(
                          label: 'Tax ID',
                          controller: _taxIdCtrl,
                          icon: Icons.badge_outlined,
                          hint: 'Tax ID',
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    _buildSection(
                      title: 'Medical',
                      children: [
                        _buildField(
                          label: 'Medical Information',
                          controller: _medicalInformationCtrl,
                          icon: Icons.medical_information_outlined,
                          hint: 'Allergies, conditions, etc.',
                          maxLines: 3,
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),
                  ],
                ),
              ),
            ),
    );
  }

  Widget _buildAvatarPicker(File? localImage) {
    return Center(
      child: Stack(
        children: [
          CircleAvatar(
            radius: 52,
            backgroundColor: kPrimary.withValues(alpha: 0.1),
            backgroundImage:
                localImage != null ? FileImage(localImage) : null,
            child: localImage == null
                ? const Icon(Icons.person,
                    size: 52, color: kPrimary)
                : null,
          ),
          Positioned(
            right: 0,
            bottom: 0,
            child: GestureDetector(
              onTap: _showImageSourceSheet,
              child: Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: kPrimary,
                  shape: BoxShape.circle,
                  border: Border.all(color: kCard, width: 2),
                ),
                child: const Icon(Icons.camera_alt,
                    size: 16, color: Colors.white),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSection({
    required String title,
    required List<Widget> children,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 8),
          child: Text(
            title,
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: kTextPrimary,
            ),
          ),
        ),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: kCard,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: kBorder),
          ),
          child: Column(children: children),
        ),
      ],
    );
  }

  Widget _buildDateField() {
    final label = _birthDate != null
        ? '${_birthDate!.year}-${_birthDate!.month.toString().padLeft(2, '0')}-${_birthDate!.day.toString().padLeft(2, '0')}'
        : 'Select date of birth';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Birth Date',
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: kTextSecondary,
          ),
        ),
        const SizedBox(height: 8),
        InkWell(
          onTap: _pickBirthDate,
          borderRadius: BorderRadius.circular(12),
          child: InputDecorator(
            decoration: const InputDecoration(
              prefixIcon: Icon(Icons.cake_outlined, size: 18),
            ),
            child: Text(
              label,
              style: TextStyle(
                color: _birthDate != null
                    ? kTextPrimary
                    : kTextSecondary,
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildField({
    required String label,
    required TextEditingController controller,
    required IconData icon,
    required String hint,
    TextInputType? keyboardType,
    String? Function(String?)? validator,
    bool enabled = true,
    int maxLines = 1,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: kTextSecondary,
          ),
        ),
        const SizedBox(height: 8),
        TextFormField(
          controller: controller,
          keyboardType: keyboardType,
          validator: validator,
          enabled: enabled,
          maxLines: maxLines,
          decoration: InputDecoration(
            hintText: hint,
            prefixIcon: Icon(icon, size: 18),
            suffixIcon: enabled
                ? null
                : const Icon(Icons.lock_outline,
                    size: 16, color: kTextSecondary),
          ),
        ),
      ],
    );
  }
}
