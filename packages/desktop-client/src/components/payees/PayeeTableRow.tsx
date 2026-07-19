// @ts-strict-ignore
import { memo, useMemo, useRef } from 'react';
import type { CSSProperties } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import {
  SvgArrowThinRight,
  SvgBookmark,
  SvgLightBulb,
} from '@actual-app/components/icons/v1';
import { Menu } from '@actual-app/components/menu';
import { Popover } from '@actual-app/components/popover';
import { theme } from '@actual-app/components/theme';
import { Tooltip } from '@actual-app/components/tooltip';
import { View } from '@actual-app/components/view';
import type { PayeeEntity } from '@actual-app/core/types/models';

import {
  Cell,
  CellButton,
  InputCell,
  Row,
  SelectCell,
  UnexposedCellContent,
} from '#components/table';
import { useContextMenu } from '#hooks/useContextMenu';
import { useSelectedDispatch, useSelectedItems } from '#hooks/useSelected';
import { useSyncedPref } from '#hooks/useSyncedPref';

import { PayeeRuleCountLabel } from './PayeeRuleCountLabel';

type RuleButtonProps = {
  ruleCount: number;
  onEdit: () => void;
  onClick: () => void;
};

function RuleButton({ ruleCount, onEdit, onClick }: RuleButtonProps) {
  return (
    <CellButton
      style={{
        borderRadius: 4,
        padding: '3px 6px',
        backgroundColor: theme.noticeBackground,
        border: '1px solid ' + theme.noticeBackground,
        color: theme.noticeTextDark,
        fontSize: 12,
        cursor: 'pointer',
        ':hover': { backgroundColor: theme.noticeBackgroundLight },
      }}
      onEdit={onEdit}
      onSelect={onClick}
    >
      <PayeeRuleCountLabel count={ruleCount} style={{ paddingRight: 5 }} />
      <SvgArrowThinRight style={{ width: 8, height: 8 }} />
    </CellButton>
  );
}

type EditablePayeeFields = keyof Pick<
  PayeeEntity,
  'name' | 'favorite' | 'learn_categories'
>;

type PayeeTableRowProps = {
  payee: PayeeEntity;
  ruleCount: number;
  transactionCount: number;
  selected: boolean;
  hovered: boolean;
  focusedField: string;
  onHover?: (id: PayeeEntity['id']) => void;
  onEdit: (id: PayeeEntity['id'], field: string) => void;
  onUpdate: <T extends EditablePayeeFields>(
    id: PayeeEntity['id'],
    field: T,
    value: PayeeEntity[T],
  ) => void;
  onDelete: (ids: PayeeEntity['id'][]) => void;
  onViewRules: (id: PayeeEntity['id']) => void;
  onCreateRule: (id: PayeeEntity['id']) => void;
  onShowTransactions: (id: PayeeEntity['id']) => void;
  style?: CSSProperties;
};

export const PayeeTableRow = memo(
  ({
    payee,
    ruleCount,
    transactionCount,
    selected,
    hovered,
    focusedField,
    onViewRules,
    onCreateRule,
    onShowTransactions,
    onHover,
    onDelete,
    onEdit,
    onUpdate,
    style,
  }: PayeeTableRowProps) => {
    const { id } = payee;
    const dispatchSelected = useSelectedDispatch();
    const selectedItems = useSelectedItems();
    const selectedIds = useMemo(() => {
      const ids =
        selectedItems && selectedItems.size > 0 ? selectedItems : [payee.id];
      return Array.from(new Set(ids));
    }, [payee, selectedItems]);

    const borderColor = selected
      ? theme.tableBorderSelected
      : theme.tableBorder;
    const backgroundFocus = hovered || focusedField === 'select';
    const [learnCategories = 'true'] = useSyncedPref('learn-categories');
    const isLearnCategoriesEnabled = String(learnCategories) === 'true';

    const { t } = useTranslation();

    const triggerRef = useRef(null);
    const { setMenuOpen, menuOpen, handleContextMenu, position } =
      useContextMenu();

    return (
      <Row
        ref={triggerRef}
        style={{
          alignItems: 'stretch',
          ...style,
          borderColor,
          backgroundColor: hovered
            ? theme.tableRowBackgroundHover
            : selected
              ? theme.tableRowBackgroundHighlight
              : backgroundFocus
                ? theme.tableRowBackgroundHover
                : theme.tableBackground,
          ...(selected && {
            backgroundColor: theme.tableRowBackgroundHighlight,
            zIndex: 100,
          }),
        }}
        data-focus-key={payee.id}
        onMouseEnter={() => onHover && onHover(payee.id)}
        onContextMenu={handleContextMenu}
      >
        <Popover
          triggerRef={triggerRef}
          placement="bottom start"
          isOpen={menuOpen}
          onOpenChange={() => setMenuOpen(false)}
          {...position}
          style={{ width: 200, margin: 1 }}
          isNonModal
        >
          <Menu
            items={[
              payee.transfer_acct == null && {
                name: 'delete',
                text: t('Delete'),
              },
              payee.transfer_acct == null && {
                name: 'favorite',
                text: payee.favorite ? t('Unfavorite') : t('Favorite'),
              },
              ruleCount > 0 && { name: 'view-rules', text: t('View rules') },
              selectedIds.length === 1 && {
                name: 'create-rule',
                text: t('Create rule'),
              },
              isLearnCategoriesEnabled &&
                (payee.learn_categories
                  ? {
                      name: 'learn',
                      text: t('Disable learning'),
                    }
                  : { name: 'learn', text: t('Enable learning') }),
            ]}
            onMenuSelect={name => {
              switch (name) {
                case 'delete':
                  onDelete(selectedIds);
                  break;
                case 'favorite':
                  selectedIds.forEach(id => {
                    onUpdate(id, 'favorite', !payee.favorite);
                  });
                  break;
                case 'learn':
                  selectedIds.forEach(id => {
                    onUpdate(id, 'learn_categories', !payee.learn_categories);
                  });
                  break;
                case 'view-rules':
                  onViewRules(id);
                  break;
                case 'create-rule':
                  onCreateRule(id);
                  break;
                default:
                  throw new Error(`Unrecognized menu option: ${String(name)}`);
              }
              setMenuOpen(false);
            }}
          />
        </Popover>
        <SelectCell
          exposed={payee.transfer_acct == null && (hovered || selected)}
          focused={focusedField === 'select'}
          selected={selected}
          onSelect={e => {
            if (payee.transfer_acct != null) {
              return;
            }
            dispatchSelected({
              type: 'select',
              id: payee.id,
              isRangeSelect: e.shiftKey,
            });
          }}
        />
        <InputCell
          value={(payee.transfer_acct ? t('Transfer: ') : '') + payee.name}
          valueStyle={
            (!selected &&
              payee.transfer_acct && { color: theme.pageTextSubdued }) ||
            (!selected && !payee.transfer_acct && { color: theme.tableText }) ||
            (selected && { color: theme.tableTextSelected })
          }
          exposed={focusedField === 'name'}
          width="flex"
          onUpdate={value =>
            !payee.transfer_acct && onUpdate(id, 'name', value)
          }
          onExpose={() => onEdit(id, 'name')}
          inputProps={{ readOnly: !!payee.transfer_acct }}
          unexposedContent={({ value, formatter }) => (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                minWidth: 0,
              }}
            >
              {payee.favorite ? <SvgBookmark style={{ width: 10 }} /> : null}
              {isLearnCategoriesEnabled && !payee.learn_categories && (
                <Tooltip content={t('Category learning disabled')}>
                  <SvgLightBulb style={{ color: 'red', width: 10 }} />
                </Tooltip>
              )}
              <UnexposedCellContent
                value={value}
                formatter={formatter}
                style={
                  !selected && payee.transfer_acct
                    ? { color: theme.pageTextSubdued }
                    : !selected
                      ? { color: theme.tableText }
                      : { color: theme.tableTextSelected }
                }
              />
            </View>
          )}
        />
        <Cell
          name="transaction-count"
          value={String(transactionCount)}
          width={160}
          textAlign="right"
        />
        <Cell
          name="rule-count"
          width={320}
          focused={focusedField === 'rule-count'}
          style={{ padding: '0 10px' }}
          plain
        >
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 8,
            }}
          >
            <RuleButton
              ruleCount={ruleCount}
              onEdit={() => onEdit(id, 'rule-count')}
              onClick={() =>
                ruleCount > 0 ? onViewRules(payee.id) : onCreateRule(payee.id)
              }
            />
            <CellButton
              style={{
                borderRadius: 4,
                padding: '3px 6px',
                fontSize: 12,
                cursor: 'pointer',
              }}
              onEdit={() => onEdit(id, 'rule-count')}
              onSelect={() => onShowTransactions(payee.id)}
            >
              <Trans>Show all transactions</Trans>
            </CellButton>
          </View>
        </Cell>
      </Row>
    );
  },
);

PayeeTableRow.displayName = 'PayeeTableRow';
