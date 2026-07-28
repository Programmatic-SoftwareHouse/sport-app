import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:nadina/core/firebase/firebase_service.dart';
import 'package:nadina/features/training/models/training_models.dart';

const _collection = 'training_plans';

class TrainingService {
  TrainingService._();
  static final instance = TrainingService._();

  CollectionReference<Map<String, dynamic>> get _col =>
      FirebaseService.firestore.collection(_collection);

  /// Real-time stream of all plans for a club.
  /// Sorted in memory to avoid requiring a Firestore composite index.
  Stream<List<TrainingPlan>> plansStream(String clubId) {
    return _col
        .where('clubId', isEqualTo: clubId)
        .snapshots()
        .map((snap) {
          final plans =
              snap.docs.map((d) => TrainingPlan.fromDoc(d)).toList();
          plans.sort((a, b) {
            if (a.createdAt == null && b.createdAt == null) return 0;
            if (a.createdAt == null) return 1;
            if (b.createdAt == null) return -1;
            return b.createdAt!.compareTo(a.createdAt!);
          });
          return plans;
        });
  }

  Future<List<TrainingPlan>> getPlans(String clubId) async {
    final snap = await _col
        .where('clubId', isEqualTo: clubId)
        .get();
    final plans = snap.docs.map((d) => TrainingPlan.fromDoc(d)).toList();
    plans.sort((a, b) {
      if (a.createdAt == null && b.createdAt == null) return 0;
      if (a.createdAt == null) return 1;
      if (b.createdAt == null) return -1;
      return b.createdAt!.compareTo(a.createdAt!);
    });
    return plans;
  }

  Future<TrainingPlan?> getPlan(String id) async {
    final doc = await _col.doc(id).get();
    if (!doc.exists) return null;
    return TrainingPlan.fromDoc(doc);
  }

  Future<String> createPlan(TrainingPlan plan) async {
    final ref = await _col.add({
      ...plan.toMap(),
      'createdAt': FieldValue.serverTimestamp(),
    });
    return ref.id;
  }

  Future<void> updatePlan(String id, TrainingPlan plan) async {
    await _col.doc(id).update(plan.toMap());
  }

  Future<void> deletePlan(String id) async {
    await _col.doc(id).delete();
  }
}
