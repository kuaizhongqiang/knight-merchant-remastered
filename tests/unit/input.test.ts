import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  createKeyActionMap,
  DEFAULT_KEY_BINDINGS,
  mapActionToCommand,
  resolveKeyAction,
  resolveMouseAction,
  ZOOM_DEFAULT,
  ZOOM_MAX,
  ZOOM_MIN,
} from '../../src/app/input.ts';

describe('输入映射（UX_CONTROLS §6 初始键位）', () => {
  it('初始默认键位与缩放范围匹配基线', () => {
    expect(ZOOM_MIN).toBe(0.75);
    expect(ZOOM_MAX).toBe(2);
    expect(ZOOM_DEFAULT).toBe(1);
    expect(resolveKeyAction('ArrowUp')).toBe('pan_up');
    expect(resolveKeyAction('KeyW')).toBe('pan_up');
    expect(resolveKeyAction('ArrowDown')).toBe('pan_down');
    expect(resolveKeyAction('ArrowLeft')).toBe('pan_left');
    expect(resolveKeyAction('ArrowRight')).toBe('pan_right');
    expect(resolveKeyAction('Home')).toBe('reset_zoom');
    expect(resolveKeyAction('Escape')).toBe('cancel');
    expect(resolveKeyAction('Space')).toBe('pause');
    expect(resolveKeyAction('Digit1')).toBe('speed_1');
    expect(resolveKeyAction('Digit2')).toBe('speed_2');
    expect(resolveKeyAction('Digit3')).toBe('speed_4');
    expect(resolveKeyAction('F10')).toBe('toggle_cheat_panel');
    expect(resolveKeyAction('F11')).toBeNull();
  });

  it('支持重绑定且不修改初始默认表', () => {
    const rebound = { ...DEFAULT_KEY_BINDINGS, toggle_cheat_panel: ['Backquote'] };
    expect(resolveKeyAction('Backquote', rebound)).toBe('toggle_cheat_panel');
    expect(resolveKeyAction('F10', rebound)).toBeNull();
    expect(createKeyActionMap().get('F10')).toBe('toggle_cheat_panel');
  });

  it('鼠标左键选择、右键取消；取消映射为 NOOP 命令', () => {
    expect(resolveMouseAction(0)).toBe('select');
    expect(resolveMouseAction(2)).toBe('cancel');
    expect(resolveMouseAction(1)).toBeNull();
    expect(mapActionToCommand('cancel', LOCAL_PLAYER_HAND_ID, 7)).toEqual({
      commandId: 7,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'NOOP',
    });
    expect(mapActionToCommand('pause', LOCAL_PLAYER_HAND_ID, 8)).toBeNull();
    expect(mapActionToCommand('select', LOCAL_PLAYER_HAND_ID, 9)).toBeNull();
  });
});
