import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Image, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../src/store/useAppStore';
import PhosphorIcon from '../../src/components/PhosphorIcon';

export default function EditProfileScreen() {
  const { profile, updateProfile } = useAppStore();
  const router = useRouter();
  const [name, setName] = useState(profile.name);
  const [signature, setSignature] = useState(profile.signature);
  const [avatar, setAvatar] = useState(profile.avatarUri);

  const pickAvatar = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1] });
    if (!res.canceled && res.assets?.[0]) setAvatar(res.assets[0].uri);
  };

  const save = () => {
    if (!name.trim()) { Alert.alert('提示', '姓名不能为空'); return; }
    updateProfile({ name: name.trim(), signature: signature.trim(), avatarUri: avatar });
    Alert.alert('成功', '个人资料已保存', [{ text: '确定', onPress: () => router.back() }]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.avatarWrap}>
        <TouchableOpacity onPress={pickAvatar}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarDefault]}>
              <Image source={require('../../assets/images/beizai-mascot.png')} style={styles.avatarImg} resizeMode="contain" />
            </View>
          )}
          <View style={styles.cameraBadge}><PhosphorIcon name="camera" size={16} color="#FFF" /></View>
        </TouchableOpacity>
        <Text style={styles.avatarHint}>点击更换头像</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>姓名</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="输入你的名字" />
        <Text style={styles.label}>个性签名</Text>
        <TextInput style={[styles.input, styles.textarea]} value={signature} onChangeText={setSignature} placeholder="写点什么介绍自己" multiline maxLength={100} />
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={save}>
        <Text style={styles.saveText}>保存</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9F8', padding: 16 },
  avatarWrap: { alignItems: 'center', paddingVertical: 20 },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  avatarDefault: { backgroundColor: '#E6F4EA', alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 80, height: 80 },
  cameraBadge: { position: 'absolute', bottom: 0, right: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: '#1B7A43', alignItems: 'center', justifyContent: 'center' },
  avatarHint: { fontSize: 12, color: '#999', marginTop: 10 },
  form: { backgroundColor: '#FFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: '#EEE' },
  label: { fontSize: 13, color: '#666', marginBottom: 8, marginTop: 12 },
  input: { borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 12, fontSize: 14, backgroundColor: '#FAFAFA' },
  textarea: { minHeight: 80, textAlignVertical: 'top' },
  saveBtn: { backgroundColor: '#1B7A43', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 24 },
  saveText: { color: '#FFF', fontSize: 15, fontWeight: '500' },
});
