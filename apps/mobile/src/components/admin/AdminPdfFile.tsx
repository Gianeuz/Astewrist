import React from 'react';
import { Text, View } from 'react-native';
import catalog from '../../reviewer/catalog.json';
import { TYPE } from '../../theme/tokens';
import { useAppTheme, useT } from '../ui';

export function AdminPdfFile({ file }: { file: string }) {
  const { colors } = useAppTheme();
  const tr = useT();
  const lecture = catalog.find((item) => item.files.includes(file));
  return (
    <View style={{ gap: 3 }}>
      {lecture && (
        <Text style={[TYPE.h4, { color: colors.text }]}>
          {lecture.title}
          {lecture.files.length > 1 &&
            ' · ' + tr('review.part') + ' ' + (lecture.files.indexOf(file) + 1)}
        </Text>
      )}
      <Text selectable style={[TYPE.bodyS, { color: colors.textSecondary }]}>
        {file}
      </Text>
    </View>
  );
}
