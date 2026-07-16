import React from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { useResponsive } from '@actual-app/components/hooks/useResponsive';
import { InitialFocus } from '@actual-app/components/initial-focus';
import { Paragraph } from '@actual-app/components/paragraph';
import { styles } from '@actual-app/components/styles';
import { View } from '@actual-app/components/view';

import { Modal, ModalCloseButton, ModalHeader } from '#components/common/Modal';
import type { Modal as ModalType } from '#modals/modalsSlice';

type ConfirmCancelNewTransactionModalProps = Extract<
  ModalType,
  { name: 'confirm-cancel-new-transaction' }
>['options'];

export function ConfirmCancelNewTransactionModal({
  onConfirm,
}: ConfirmCancelNewTransactionModalProps) {
  const { t } = useTranslation();
  const { isNarrowWidth } = useResponsive();
  const narrowButtonStyle = isNarrowWidth
    ? {
        height: styles.mobileMinHeight,
      }
    : {};

  return (
    <Modal name="confirm-cancel-new-transaction">
      {({ state }) => (
        <>
          <ModalHeader
            title={t('Cancel new transaction?')}
            rightContent={<ModalCloseButton onPress={() => state.close()} />}
          />
          <View style={{ lineHeight: 1.5 }}>
            <Paragraph>
              <Trans>
                Are you sure you want to cancel? Any information you entered
                will be lost.
              </Trans>
            </Paragraph>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'flex-end',
              }}
            >
              <InitialFocus>
                <Button
                  style={{
                    marginRight: 10,
                    ...narrowButtonStyle,
                  }}
                  onPress={() => state.close()}
                >
                  <Trans>Keep editing</Trans>
                </Button>
              </InitialFocus>
              <Button
                variant="primary"
                style={narrowButtonStyle}
                onPress={() => {
                  onConfirm();
                  state.close();
                }}
              >
                <Trans>Cancel transaction</Trans>
              </Button>
            </View>
          </View>
        </>
      )}
    </Modal>
  );
}
