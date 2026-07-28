import 'package:flutter/material.dart';
import 'package:nadina/shared/widgets/menu_button.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:nadina/app/theme.dart';
import 'package:nadina/core/api/api_client.dart';
import 'package:nadina/core/api/endpoints.dart';
import 'package:nadina/core/providers/session_provider.dart';
import 'package:nadina/shared/widgets/loading_widget.dart';

final _paymentsProvider =
    FutureProvider.autoDispose.family<Map<String, List>, String>(
        (ref, clubId) async {
  final results = await Future.wait([
    apiClient
        .get(Endpoints.payments.transactions(clubId))
        .then((r) => r.data)
        .catchError((_) => {'data': []}),
    apiClient
        .get(Endpoints.payments.subscriptions(clubId))
        .then((r) => r.data)
        .catchError((_) => {'data': []}),
  ]);

  List getList(dynamic d) {
    if (d is Map) {
      final data = d['data'];
      if (data is List) return data;
      if (data is Map) return data['items'] as List? ?? [];
    }
    return [];
  }

  return {
    'transactions': getList(results[0]),
    'subscriptions': getList(results[1]),
  };
});

class PaymentsPage extends ConsumerStatefulWidget {
  const PaymentsPage({super.key});

  @override
  ConsumerState<PaymentsPage> createState() =>
      _PaymentsPageState();
}

class _PaymentsPageState extends ConsumerState<PaymentsPage>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final clubId = session.selectedClubId;

    return Scaffold(
      backgroundColor: kBackground,
      appBar: AppBar(
        leading: const MenuButton(),
        title: const Text('Payments'),
        bottom: TabBar(
          controller: _tabController,
          labelColor: kPrimary,
          unselectedLabelColor: kTextSecondary,
          indicatorColor: kPrimary,
          indicatorSize: TabBarIndicatorSize.label,
          tabs: const [
            Tab(text: 'Transactions'),
            Tab(text: 'Subscriptions'),
          ],
        ),
      ),
      body: clubId == null
          ? const EmptyStateWidget(
              icon: Icons.payment_outlined,
              title: 'No club selected',
              subtitle: 'Select a club to view payments.',
            )
          : _PaymentsBody(
              clubId: clubId,
              tabController: _tabController,
            ),
    );
  }
}

class _PaymentsBody extends ConsumerWidget {
  const _PaymentsBody({
    required this.clubId,
    required this.tabController,
  });
  final String clubId;
  final TabController tabController;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final paymentsAsync = ref.watch(_paymentsProvider(clubId));

    return paymentsAsync.when(
      loading: () => const LoadingWidget(
          message: 'Loading payment data...'),
      error: (e, _) => ErrorWidget2(
        message: 'Failed to load payments',
        onRetry: () =>
            ref.invalidate(_paymentsProvider(clubId)),
      ),
      data: (data) {
        final transactions = data['transactions'] ?? [];
        final subscriptions = data['subscriptions'] ?? [];

        return TabBarView(
          controller: tabController,
          children: [
            _TransactionsList(transactions: transactions),
            _SubscriptionsList(subscriptions: subscriptions),
          ],
        );
      },
    );
  }
}

class _TransactionsList extends StatelessWidget {
  const _TransactionsList({required this.transactions});
  final List transactions;

  @override
  Widget build(BuildContext context) {
    if (transactions.isEmpty) {
      return const EmptyStateWidget(
        icon: Icons.receipt_long_outlined,
        title: 'No transactions yet',
        subtitle: 'Transactions will appear here.',
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: transactions.length,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (_, i) =>
          _TransactionCard(tx: transactions[i] as Map),
    );
  }
}

class _TransactionCard extends StatelessWidget {
  const _TransactionCard({required this.tx});
  final Map tx;

  @override
  Widget build(BuildContext context) {
    final description = tx['description']?.toString() ??
        tx['name']?.toString() ??
        'Transaction';
    final amount = tx['amount'];
    final currency = tx['currency']?.toString() ?? 'USD';
    final status = tx['status']?.toString() ?? '';
    final createdAt = tx['createdAt']?.toString();
    DateTime? date = createdAt != null
        ? DateTime.tryParse(createdAt)?.toLocal()
        : null;

    Color statusColor;
    switch (status.toLowerCase()) {
      case 'paid':
      case 'succeeded':
      case 'completed':
        statusColor = const Color(0xFF10B981);
        break;
      case 'pending':
        statusColor = const Color(0xFFEAB308);
        break;
      case 'failed':
      case 'refunded':
        statusColor = kSecondary;
        break;
      default:
        statusColor = kTextSecondary;
    }

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: kBorder),
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: statusColor.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(Icons.receipt_outlined,
                color: statusColor, size: 20),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(description,
                    style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        color: kTextPrimary),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis),
                if (date != null)
                  Text(
                    DateFormat('MMM d, y').format(date),
                    style: const TextStyle(
                        fontSize: 11, color: kTextSecondary),
                  ),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              if (amount != null)
                Text(
                  '${amount is num ? amount.toStringAsFixed(2) : amount} $currency',
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    color: kTextPrimary,
                  ),
                ),
              Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: statusColor.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  status.isEmpty ? 'Unknown' : status,
                  style: TextStyle(
                      fontSize: 10,
                      color: statusColor,
                      fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _SubscriptionsList extends StatelessWidget {
  const _SubscriptionsList({required this.subscriptions});
  final List subscriptions;

  @override
  Widget build(BuildContext context) {
    if (subscriptions.isEmpty) {
      return const EmptyStateWidget(
        icon: Icons.subscriptions_outlined,
        title: 'No subscriptions yet',
        subtitle: 'Subscriptions will appear here.',
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: subscriptions.length,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (_, i) =>
          _SubCard(sub: subscriptions[i] as Map),
    );
  }
}

class _SubCard extends StatelessWidget {
  const _SubCard({required this.sub});
  final Map sub;

  @override
  Widget build(BuildContext context) {
    final name = sub['name']?.toString() ??
        (sub['product'] as Map?)?['name']?.toString() ??
        'Subscription';
    final status = sub['status']?.toString() ?? '';
    final amount = sub['amount'];
    final currency = sub['currency']?.toString() ?? 'USD';
    final interval = sub['interval']?.toString();
    final isActive = status.toLowerCase() == 'active';

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: kCard,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: isActive ? kPrimary.withValues(alpha: 0.3) : kBorder,
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: kPrimary.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Icon(Icons.subscriptions_outlined,
                color: kPrimary, size: 20),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name,
                    style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: kTextPrimary)),
                if (interval != null)
                  Text('Billed $interval',
                      style: const TextStyle(
                          fontSize: 12, color: kTextSecondary)),
              ],
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              if (amount != null)
                Text(
                  '${amount is num ? amount.toStringAsFixed(2) : amount} $currency',
                  style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      color: kTextPrimary),
                ),
              Container(
                padding: const EdgeInsets.symmetric(
                    horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: isActive
                      ? const Color(0xFF10B981).withValues(alpha: 0.1)
                      : kSurface,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  status.isEmpty ? 'Unknown' : status,
                  style: TextStyle(
                      fontSize: 10,
                      color: isActive
                          ? const Color(0xFF10B981)
                          : kTextSecondary,
                      fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
