export function Teacher()
{
    return {
        id: 'teacher',
        name: '👩‍🏫 Вчителька англійської',

        mouthSelector: '#mouthGroup',

        tts: {
            rate: 0.75,
            pitch: 1.05
        },

        svg: `
<svg width="260" height="260" viewBox="0 0 260 260">
    <ellipse cx="130" cy="125" rx="92" ry="102" fill="#7a4a32"/>
    <circle cx="130" cy="36" r="26" fill="#7a4a32"/>
    <circle cx="130" cy="135" r="73" fill="#ffe0cc"/>
    <path d="M60 120 Q75 55 135 62 Q190 66 202 122 Q165 92 120 88 Q90 100 60 120Z" fill="#7a4a32"/>

    <circle class="eye" cx="105" cy="128" r="6" fill="#3d2b24"/>
    <circle class="eye" cx="155" cy="128" r="6" fill="#3d2b24"/>
    <g fill="none" stroke="#3b5bdb" stroke-width="4">
        <circle cx="105" cy="128" r="19"/>
        <circle cx="155" cy="128" r="19"/>
        <path d="M124 126 Q130 121 136 126"/>
    </g>

    <g id="mouthGroup">
        <ellipse cx="130" cy="171" rx="17" ry="6" fill="#d96c6c"/>
    </g>
    <path d="M88 215 Q130 235 172 215 L185 260 L75 260Z" fill="#4c6ef5"/>
</svg>`
    };
}
