import {
    addProfileBadge,
    BadgePosition,
    BadgeUserArgs,
    ProfileBadge,
    removeProfileBadge
} from "@api/Badges";

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

import {
    UserStore,
    useEffect,
    useRef
} from "@webpack/common";


type BadgeKind =
    | "nitro"
    | "boost"
    | "quest"
    | "orbs"
    | "lastMeadow"
    | "legacyUsername"
    | "staff"
    | "partner"
    | "hypesquadEvents"
    | "bravery"
    | "brilliance"
    | "balance"
    | "bugHunter1"
    | "bugHunter2"
    | "moderator"
    | "earlySupporter"
    | "earlyDeveloper"
    | "activeDeveloper"
    | "other";


interface BadgeLike {
    id?: string;
    key?: string;
    description?: string;

    icon?: string;
    iconSrc?: string;
    fallbackIconSrc?: string;

    link?: string;

    [key: string]: any;
}


const LAST_MEADOW_HASH =
    "ca105ad9cfc8580c765101d17bbb2323";


const LABELS: Record<BadgeKind, string> = {
    nitro: "Nitro",
    boost: "Server Booster",

    quest: "Quest",
    orbs: "Orbs",
    lastMeadow: "Last Meadow",
    legacyUsername: "Legacy Username",

    staff: "Discord Staff",
    partner: "Partner",

    hypesquadEvents: "HypeSquad Events",
    bravery: "HypeSquad Bravery",
    brilliance: "HypeSquad Brilliance",
    balance: "HypeSquad Balance",

    bugHunter1: "Bug Hunter 1",
    bugHunter2: "Bug Hunter 2",

    moderator: "Moderator Alumni",

    earlySupporter: "Early Supporter",
    earlyDeveloper: "Early Verified Developer",
    activeDeveloper: "Active Developer",

    other: "Other"
};


const ADDABLE_BADGES: BadgeKind[] = [
    "staff",
    "partner",

    "hypesquadEvents",

    "bravery",
    "brilliance",
    "balance",

    "bugHunter1",
    "bugHunter2",

    "moderator",

    "earlySupporter",
    "earlyDeveloper",
    "activeDeveloper"
];


const HIDEABLE_BADGES: BadgeKind[] = [
    "nitro",
    "boost",

    "quest",
    "orbs",
    "lastMeadow",
    "legacyUsername",

    "staff",
    "partner",

    "hypesquadEvents",

    "bravery",
    "brilliance",
    "balance",

    "bugHunter1",
    "bugHunter2",

    "moderator",

    "earlySupporter",
    "earlyDeveloper",
    "activeDeveloper"
];


const ORDERABLE_BADGES: BadgeKind[] = [
    "nitro",
    "boost",

    "quest",
    "orbs",
    "lastMeadow",
    "legacyUsername",

    "staff",
    "partner",

    "hypesquadEvents",

    "bravery",
    "brilliance",
    "balance",

    "bugHunter1",
    "bugHunter2",

    "moderator",

    "earlySupporter",
    "earlyDeveloper",
    "activeDeveloper"
];


function parseSet(
    value: string | undefined
): Set<string> {

    if (!value)
        return new Set();

    return new Set(
        value
            .split(",")
            .map(x => x.trim())
            .filter(Boolean)
    );
}


function serializeSet(
    set: Set<string>
): string {

    return [...set].join(",");
}


function parseOrder(
    value: string | undefined
): BadgeKind[] {

    if (!value)
        return [];


    const result: BadgeKind[] = [];


    for (const entry of value.split(",")) {

        const kind =
            entry.trim() as BadgeKind;


        if (
            !ORDERABLE_BADGES.includes(kind) ||
            result.includes(kind)
        ) {
            continue;
        }


        result.push(kind);
    }


    return result;
}


function serializeOrder(
    order: BadgeKind[]
): string {

    return order.join(",");
}


const settings = definePluginSettings({

    nitroStyle: {
        type: OptionType.SELECT,

        description:
            "Nitro evrimini seç",

        options: [
            {
                label: "Gerçek / Orijinal",
                value: "actual",
                default: true
            },

            {
                label: "1 Ay • Bronze",
                value: "1"
            },

            {
                label: "3 Ay • Silver",
                value: "3"
            },

            {
                label: "6 Ay • Gold",
                value: "6"
            },

            {
                label: "1 Yıl • Platinum",
                value: "12"
            },

            {
                label: "2 Yıl • Diamond",
                value: "24"
            },

            {
                label: "3 Yıl • Emerald",
                value: "36"
            },

            {
                label: "5 Yıl • Ruby",
                value: "60"
            },

            {
                label: "6+ Yıl • Opal",
                value: "72"
            }
        ],

        restartNeeded: false
    },


    boostStyle: {
        type: OptionType.SELECT,

        description:
            "Boost evrimini seç",

        options: [
            {
                label: "Gerçek / Orijinal",
                value: "actual",
                default: true
            },

            {
                label: "1 Ay",
                value: "1"
            },

            {
                label: "2 Ay",
                value: "2"
            },

            {
                label: "3 Ay",
                value: "3"
            },

            {
                label: "6 Ay",
                value: "6"
            },

            {
                label: "9 Ay",
                value: "9"
            },

            {
                label: "1 Yıl",
                value: "12"
            },

            {
                label: "15 Ay",
                value: "15"
            },

            {
                label: "18 Ay",
                value: "18"
            },

            {
                label: "2 Yıl",
                value: "24"
            }
        ],

        restartNeeded: false
    },


    extraBadges: {
        type: OptionType.STRING,
        description: "Extra Badges",
        default: "",
        hidden: true,
        restartNeeded: false
    },


    hiddenBadges: {
        type: OptionType.STRING,
        description: "Hidden Badges",
        default: "",
        hidden: true,
        restartNeeded: false
    },


    badgeOrder: {
        type: OptionType.STRING,
        description: "Badge Order",
        default: "",
        hidden: true,
        restartNeeded: false
    }

});


function BadgeManager() {

    const current =
        settings.use([
            "extraBadges",
            "hiddenBadges",
            "badgeOrder"
        ]);


    const extras =
        parseSet(
            current.extraBadges
        );


    const hidden =
        parseSet(
            current.hiddenBadges
        );


    const order =
        parseOrder(
            current.badgeOrder
        );


    function addExtra(
        kind: string
    ) {

        if (!kind)
            return;


        const next =
            new Set(extras);


        next.add(kind);


        settings.store.extraBadges =
            serializeSet(next);
    }


    function removeExtra(
        kind: string
    ) {

        const next =
            new Set(extras);


        next.delete(kind);


        settings.store.extraBadges =
            serializeSet(next);
    }


    function hideBadge(
        kind: string
    ) {

        if (!kind)
            return;


        const next =
            new Set(hidden);


        next.add(kind);


        settings.store.hiddenBadges =
            serializeSet(next);
    }


    function unhideBadge(
        kind: string
    ) {

        const next =
            new Set(hidden);


        next.delete(kind);


        settings.store.hiddenBadges =
            serializeSet(next);
    }


    function addOrder(
        kind: string
    ) {

        if (!kind)
            return;


        const badge =
            kind as BadgeKind;


        if (
            order.includes(badge)
        ) {
            return;
        }


        settings.store.badgeOrder =
            serializeOrder([
                ...order,
                badge
            ]);
    }


    function removeOrder(
        kind: BadgeKind
    ) {

        settings.store.badgeOrder =
            serializeOrder(
                order.filter(
                    item =>
                        item !== kind
                )
            );
    }


    function moveOrder(
        kind: BadgeKind,
        position: number
    ) {

        const next =
            [...order];


        const oldIndex =
            next.indexOf(kind);


        if (
            oldIndex === -1
        ) {
            return;
        }


        next.splice(
            oldIndex,
            1
        );


        const safePosition =
            Math.max(
                1,
                Math.min(
                    position,
                    next.length + 1
                )
            );


        next.splice(
            safePosition - 1,
            0,
            kind
        );


        settings.store.badgeOrder =
            serializeOrder(next);
    }


    const selectStyle = {
        width: "100%",
        height: "36px",

        border:
            "1px solid var(--input-border, transparent)",

        borderRadius: "6px",

        padding: "0 10px",

        color:
            "var(--text-normal)",

        background:
            "var(--input-background)"
    };


    const chipContainer = {
        display: "flex",

        flexWrap:
            "wrap" as const,

        gap: "6px",

        marginTop: "8px"
    };


    const chipStyle = {
        border: "none",

        borderRadius: "5px",

        padding: "4px 7px",

        cursor: "pointer",

        color:
            "var(--text-normal)",

        background:
            "var(--background-modifier-accent)"
    };


    const orderRowStyle = {
        display: "flex",

        alignItems: "center",

        gap: "8px",

        padding: "6px 8px",

        marginTop: "6px",

        borderRadius: "6px",

        background:
            "var(--background-modifier-accent)"
    };


    const positionStyle = {
        width: "60px",

        height: "30px",

        borderRadius: "5px",

        color:
            "var(--text-normal)",

        background:
            "var(--input-background)",

        border:
            "1px solid var(--input-border, transparent)"
    };


    return (

        <div>


            <div
                style={{
                    marginBottom:
                        "15px"
                }}
            >

                <div
                    style={{
                        fontWeight: 600,
                        marginBottom: "6px"
                    }}
                >
                    Badge Ekle
                </div>


                <select
                    value=""
                    style={selectStyle}

                    onChange={event => {

                        addExtra(
                            event.currentTarget.value
                        );

                        event.currentTarget.value =
                            "";
                    }}
                >

                    <option value="">
                        Badge seç...
                    </option>


                    {
                        ADDABLE_BADGES

                            .filter(
                                kind =>
                                    !extras.has(kind)
                            )

                            .map(
                                kind => (

                                    <option
                                        key={kind}
                                        value={kind}
                                    >
                                        {LABELS[kind]}
                                    </option>

                                )
                            )
                    }

                </select>


                {
                    extras.size > 0 && (

                        <div style={chipContainer}>

                            {
                                [...extras].map(
                                    kind => (

                                        <button
                                            key={kind}
                                            type="button"

                                            style={chipStyle}

                                            onClick={() =>
                                                removeExtra(
                                                    kind
                                                )
                                            }
                                        >
                                            {
                                                LABELS[
                                                    kind as BadgeKind
                                                ] ?? kind
                                            }

                                            {" ×"}
                                        </button>

                                    )
                                )
                            }

                        </div>

                    )
                }

            </div>


            <div
                style={{
                    marginBottom:
                        "15px"
                }}
            >

                <div
                    style={{
                        fontWeight: 600,
                        marginBottom: "6px"
                    }}
                >
                    Badge Gizle
                </div>


                <select
                    value=""
                    style={selectStyle}

                    onChange={event => {

                        hideBadge(
                            event.currentTarget.value
                        );

                        event.currentTarget.value =
                            "";
                    }}
                >

                    <option value="">
                        Badge seç...
                    </option>


                    {
                        HIDEABLE_BADGES

                            .filter(
                                kind =>
                                    !hidden.has(kind)
                            )

                            .map(
                                kind => (

                                    <option
                                        key={kind}
                                        value={kind}
                                    >
                                        {LABELS[kind]}
                                    </option>

                                )
                            )
                    }

                </select>


                {
                    hidden.size > 0 && (

                        <div style={chipContainer}>

                            {
                                [...hidden].map(
                                    kind => (

                                        <button
                                            key={kind}
                                            type="button"

                                            style={chipStyle}

                                            onClick={() =>
                                                unhideBadge(
                                                    kind
                                                )
                                            }
                                        >
                                            {
                                                LABELS[
                                                    kind as BadgeKind
                                                ] ?? kind
                                            }

                                            {" ×"}
                                        </button>

                                    )
                                )
                            }

                        </div>

                    )
                }

            </div>


            <div>

                <div
                    style={{
                        fontWeight: 600,
                        marginBottom: "6px"
                    }}
                >
                    Badge Sırası
                </div>


                <select
                    value=""
                    style={selectStyle}

                    onChange={event => {

                        addOrder(
                            event.currentTarget.value
                        );

                        event.currentTarget.value =
                            "";
                    }}
                >

                    <option value="">
                        Sıralanacak badge seç...
                    </option>


                    {
                        ORDERABLE_BADGES

                            .filter(
                                kind =>
                                    !order.includes(kind)
                            )

                            .map(
                                kind => (

                                    <option
                                        key={kind}
                                        value={kind}
                                    >
                                        {LABELS[kind]}
                                    </option>

                                )
                            )
                    }

                </select>


                {
                    order.map(
                        (
                            kind,
                            index
                        ) => (

                            <div
                                key={kind}
                                style={orderRowStyle}
                            >

                                <select
                                    value={
                                        index + 1
                                    }

                                    style={
                                        positionStyle
                                    }

                                    onChange={
                                        event =>
                                            moveOrder(
                                                kind,
                                                Number(
                                                    event.currentTarget.value
                                                )
                                            )
                                    }
                                >

                                    {
                                        order.map(
                                            (
                                                _,
                                                position
                                            ) => (

                                                <option
                                                    key={
                                                        position
                                                    }

                                                    value={
                                                        position + 1
                                                    }
                                                >
                                                    {
                                                        position + 1
                                                    }
                                                </option>

                                            )
                                        )
                                    }

                                </select>


                                <span
                                    style={{
                                        flex: 1
                                    }}
                                >
                                    {
                                        LABELS[
                                            kind
                                        ]
                                    }
                                </span>


                                <button
                                    type="button"

                                    style={
                                        chipStyle
                                    }

                                    onClick={
                                        () =>
                                            removeOrder(
                                                kind
                                            )
                                    }
                                >
                                    ×
                                </button>

                            </div>

                        )
                    )
                }

            </div>

        </div>

    );
}


function discordBadge(
    hash: string
): string {

    return (
        "https://cdn.discordapp.com/" +
        `badge-icons/${hash}.png?size=64`
    );
}


const EXTRA_BADGE_DATA:
    Partial<
        Record<
            BadgeKind,
            {
                description: string;
                iconSrc: string;
                link?: string;
            }
        >
    > = {

        staff: {
            description:
                "Discord Staff",

            iconSrc:
                discordBadge(
                    "5e74e9b61934fc1f67c65515d1f7e60d"
                ),

            link:
                "https://discord.com/company"
        },


        partner: {
            description:
                "Partnered Server Owner",

            iconSrc:
                discordBadge(
                    "3f9748e53446a137a052f3454e2de41e"
                ),

            link:
                "https://discord.com/partners"
        },


        hypesquadEvents: {
            description:
                "HypeSquad Events",

            iconSrc:
                discordBadge(
                    "bf01d1073931f921909045f3a39fd264"
                )
        },


        bravery: {
            description:
                "HypeSquad Bravery",

            iconSrc:
                discordBadge(
                    "8a88d63823d8a71cd5e390baa45efa02"
                )
        },


        brilliance: {
            description:
                "HypeSquad Brilliance",

            iconSrc:
                discordBadge(
                    "011940fd013da3f7fb926e4a1cd2e618"
                )
        },


        balance: {
            description:
                "HypeSquad Balance",

            iconSrc:
                discordBadge(
                    "3aa41de486fa12454c3761e8e223442e"
                )
        },


        bugHunter1: {
            description:
                "Discord Bug Hunter",

            iconSrc:
                discordBadge(
                    "2717692c7dca7289b35297368a940dd0"
                )
        },


        bugHunter2: {
            description:
                "Discord Bug Hunter",

            iconSrc:
                discordBadge(
                    "848f79194d4be5ff5f81505cbd0ce1e6"
                )
        },


        moderator: {
            description:
                "Moderator Programs Alumni",

            iconSrc:
                discordBadge(
                    "fee1624003e2fee35cb398e125dc479b"
                )
        },


        earlySupporter: {
            description:
                "Early Supporter",

            iconSrc:
                discordBadge(
                    "7060786766c9c840eb3019e725d2b358"
                )
        },


        earlyDeveloper: {
            description:
                "Early Verified Bot Developer",

            iconSrc:
                discordBadge(
                    "6df5892e0f35b051f8b61eace34f4967"
                )
        },


        activeDeveloper: {
            description:
                "Active Developer",

            iconSrc:
                discordBadge(
                    "6bdc42827a38498929a4920da12695d9"
                )
        }

};


const LOCAL_PREFIX =
    "vc-pbm-local-";


const localBadgeProvider:
    ProfileBadge = {

        id:
            `${LOCAL_PREFIX}provider`,

        key:
            `${LOCAL_PREFIX}provider`,

        position:
            BadgePosition.START,


        shouldShow(
            { userId }: BadgeUserArgs
        ) {

            return (
                UserStore
                    .getCurrentUser()
                    ?.id ===
                userId
            );
        },


        getBadges() {

            const enabled =
                parseSet(
                    settings.store
                        .extraBadges
                );


            const result:
                ProfileBadge[] = [];


            for (
                const kind
                of ADDABLE_BADGES
            ) {

                if (
                    !enabled.has(
                        kind
                    )
                ) {
                    continue;
                }


                const data =
                    EXTRA_BADGE_DATA[
                        kind
                    ];


                if (!data)
                    continue;


                result.push({

                    id:
                        `${LOCAL_PREFIX}${kind}`,

                    key:
                        `${LOCAL_PREFIX}${kind}`,

                    description:
                        data.description,

                    iconSrc:
                        data.iconSrc,

                    link:
                        data.link,

                    position:
                        BadgePosition.START,

                    props: {

                        style: {
                            width: "20px",
                            height: "20px",

                            minWidth: "20px",
                            minHeight: "20px",

                            objectFit:
                                "contain"
                        }

                    }

                });
            }


            return result;
        }

    };


function badgeSearchText(
    badge: BadgeLike
): string {

    const parts:
        string[] = [];


    function add(
        value: any
    ) {

        if (
            typeof value ===
            "string"
        ) {

            parts.push(
                value.toLowerCase()
            );
        }
    }


    add(badge?.id);
    add(badge?.key);
    add(badge?.description);
    add(badge?.icon);
    add(badge?.iconSrc);
    add(badge?.fallbackIconSrc);
    add(badge?.link);


    try {

        for (
            const value
            of Object.values(
                badge ?? {}
            )
        ) {

            if (
                typeof value ===
                "string"
            ) {

                add(value);

                continue;
            }


            if (
                value &&
                typeof value ===
                    "object" &&
                !Array.isArray(value)
            ) {

                try {

                    for (
                        const nested
                        of Object.values(value)
                    ) {

                        if (
                            typeof nested ===
                            "string"
                        ) {

                            add(nested);
                        }
                    }

                } catch {

                }
            }
        }

    } catch {

    }


    return parts.join(" ");
}


function getBadgeKind(
    badge: BadgeLike
): BadgeKind {

    if (!badge)
        return "other";


    const id =
        String(
            badge.id ?? ""
        ).toLowerCase();


    const text =
        badgeSearchText(
            badge
        );


    if (
        id.startsWith(
            LOCAL_PREFIX
        )
    ) {

        const localKind =
            id.slice(
                LOCAL_PREFIX.length
            );


        if (
            localKind in LABELS
        ) {

            return localKind as BadgeKind;
        }
    }


    if (
        text.includes(
            LAST_MEADOW_HASH
        )
    ) {

        return "lastMeadow";
    }


    if (
        id.includes(
            "guild_booster"
        ) ||

        id.includes(
            "guild-booster"
        ) ||

        text.includes(
            "server booster"
        ) ||

        text.includes(
            "server boosting"
        ) ||

        text.includes(
            "boosting since"
        ) ||

        text.includes(
            "guild_booster"
        )
    ) {

        return "boost";
    }


    if (
        id.includes(
            "premium_tenure"
        ) ||

        id.includes(
            "premium-tenure"
        ) ||

        text.includes(
            "premium_tenure"
        ) ||

        text.includes(
            "nitro subscriber"
        ) ||

        text.includes(
            "nitro since"
        ) ||

        String(
            badge.description ?? ""
        ).toLowerCase() ===
            "subscriber"
    ) {

        return "nitro";
    }


    if (
        id ===
            "quest_completed" ||

        id.includes(
            "quest_completed"
        ) ||

        id.includes(
            "quest-completed"
        ) ||

        text.includes(
            "completed a quest"
        ) ||

        text.includes(
            "quest badge"
        )
    ) {

        return "quest";
    }


    if (
        id ===
            "orb_profile_badge" ||

        id.includes(
            "orb_profile"
        ) ||

        id.includes(
            "orb-profile"
        ) ||

        text.includes(
            "collected the orb"
        ) ||

        text.includes(
            "orbs badge"
        ) ||

        text.includes(
            "orb profile badge"
        ) ||

        text.includes(
            "orbs apprentice"
        )
    ) {

        return "orbs";
    }


    if (
        id.includes(
            "last_meadow"
        ) ||

        id.includes(
            "last-meadow"
        ) ||

        id.includes(
            "lastmeadow"
        ) ||

        id.includes(
            "meadow"
        ) ||

        text.includes(
            "last meadow online"
        ) ||

        text.includes(
            "last meadow"
        ) ||

        text.includes(
            "last_meadow"
        ) ||

        text.includes(
            "last-meadow"
        ) ||

        text.includes(
            "meadow online"
        )
    ) {

        return "lastMeadow";
    }


    if (
        id.includes(
            "legacy_username"
        ) ||

        text.includes(
            "legacy username"
        ) ||

        text.includes(
            "originally known as"
        )
    ) {

        return "legacyUsername";
    }


    if (
        id === "staff" ||

        text.includes(
            "discord staff"
        )
    ) {

        return "staff";
    }


    if (
        id === "partner" ||

        text.includes(
            "partnered server owner"
        )
    ) {

        return "partner";
    }


    if (
        id === "hypesquad" ||

        text.includes(
            "hypesquad events"
        )
    ) {

        return "hypesquadEvents";
    }


    if (
        id ===
            "hypesquad_house_1" ||

        text.includes(
            "hypesquad bravery"
        ) ||

        text.includes(
            "bravery"
        )
    ) {

        return "bravery";
    }


    if (
        id ===
            "hypesquad_house_2" ||

        text.includes(
            "hypesquad brilliance"
        ) ||

        text.includes(
            "brilliance"
        )
    ) {

        return "brilliance";
    }


    if (
        id ===
            "hypesquad_house_3" ||

        text.includes(
            "hypesquad balance"
        ) ||

        text.includes(
            "balance"
        )
    ) {

        return "balance";
    }


    if (
        id.includes(
            "bug_hunter_level_2"
        ) ||

        text.includes(
            "bug hunter level 2"
        ) ||

        text.includes(
            "bughunter-2"
        )
    ) {

        return "bugHunter2";
    }


    if (
        id.includes(
            "bug_hunter_level_1"
        ) ||

        text.includes(
            "bug hunter level 1"
        ) ||

        text.includes(
            "bughunter-1"
        )
    ) {

        return "bugHunter1";
    }


    if (
        id.includes(
            "certified_moderator"
        ) ||

        text.includes(
            "moderator programs alumni"
        )
    ) {

        return "moderator";
    }


    if (
        id.includes(
            "early_supporter"
        ) ||

        text.includes(
            "early supporter"
        )
    ) {

        return "earlySupporter";
    }


    if (
        id.includes(
            "verified_developer"
        ) ||

        text.includes(
            "early verified bot developer"
        )
    ) {

        return "earlyDeveloper";
    }


    if (
        id.includes(
            "active_developer"
        ) ||

        text.includes(
            "active developer"
        )
    ) {

        return "activeDeveloper";
    }


    return "other";
}


const RAW =
    "https://raw.githubusercontent.com/" +
    "Fmasterpro27/Discord-badges/main/assets/";


const NITRO_IMAGES:
    Record<string, string> = {

        "1":
            `${RAW}nitro_badge/bronze.png`,

        "3":
            `${RAW}nitro_badge/silver.png`,

        "6":
            `${RAW}nitro_badge/gold.png`,

        "12":
            `${RAW}nitro_badge/platinum.png`,

        "24":
            `${RAW}nitro_badge/diamond.png`,

        "36":
            `${RAW}nitro_badge/emerald.png`,

        "60":
            `${RAW}nitro_badge/ruby.png`,

        "72":
            `${RAW}nitro_badge/opal.png`
    };


const BOOST_IMAGES:
    Record<string, string> = {

        "1":
            `${RAW}nitro_booster/discordboost1.svg`,

        "2":
            `${RAW}nitro_booster/discordboost2.svg`,

        "3":
            `${RAW}nitro_booster/discordboost3.svg`,

        "6":
            `${RAW}nitro_booster/discordboost4.svg`,

        "9":
            `${RAW}nitro_booster/discordboost5.svg`,

        "12":
            `${RAW}nitro_booster/discordboost6.svg`,

        "15":
            `${RAW}nitro_booster/discordboost7.svg`,

        "18":
            `${RAW}nitro_booster/discordboost8.svg`,

        "24":
            `${RAW}nitro_booster/discordboost9.svg`
    };


function saveWrapper(
    wrapper: HTMLElement
) {

    if (
        wrapper.dataset
            .pbmTouched === "1"
    ) {
        return;
    }


    wrapper.dataset
        .pbmTouched = "1";


    wrapper.dataset
        .pbmDisplay =
        wrapper.style.display;


    wrapper.dataset
        .pbmOverflow =
        wrapper.style.overflow;


    wrapper.dataset
        .pbmOrder =
        wrapper.style.order;
}


function restoreWrapper(
    wrapper: HTMLElement
) {

    if (
        wrapper.dataset
            .pbmTouched !== "1"
    ) {
        return;
    }


    wrapper.style.display =
        wrapper.dataset
            .pbmDisplay ?? "";


    wrapper.style.overflow =
        wrapper.dataset
            .pbmOverflow ?? "";


    wrapper.style.order =
        wrapper.dataset
            .pbmOrder ?? "";
}


function saveImage(
    image: HTMLImageElement
) {

    if (
        image.dataset
            .pbmImageTouched === "1"
    ) {
        return;
    }


    image.dataset
        .pbmImageTouched = "1";


    image.dataset
        .pbmOriginalSrc =
        image.src;


    image.dataset
        .pbmWidth =
        image.style.width;


    image.dataset
        .pbmHeight =
        image.style.height;


    image.dataset
        .pbmMinWidth =
        image.style.minWidth;


    image.dataset
        .pbmMinHeight =
        image.style.minHeight;


    image.dataset
        .pbmObjectFit =
        image.style.objectFit;


    image.dataset
        .pbmMarginLeft =
        image.style.marginLeft;


    image.dataset
        .pbmMarginRight =
        image.style.marginRight;


    image.dataset
        .pbmTransform =
        image.style.transform;
}


function restoreImage(
    image: HTMLImageElement
) {

    if (
        image.dataset
            .pbmImageTouched !== "1"
    ) {
        return;
    }


    const original =
        image.dataset
            .pbmOriginalSrc;


    if (
        original &&
        image.src !== original
    ) {

        image.src =
            original;
    }


    image.onerror = null;


    image.style.width =
        image.dataset
            .pbmWidth ?? "";


    image.style.height =
        image.dataset
            .pbmHeight ?? "";


    image.style.minWidth =
        image.dataset
            .pbmMinWidth ?? "";


    image.style.minHeight =
        image.dataset
            .pbmMinHeight ?? "";


    image.style.objectFit =
        image.dataset
            .pbmObjectFit ?? "";


    image.style.marginLeft =
        image.dataset
            .pbmMarginLeft ?? "";


    image.style.marginRight =
        image.dataset
            .pbmMarginRight ?? "";


    image.style.transform =
        image.dataset
            .pbmTransform ?? "";
}


function directChildOf(
    parent: HTMLElement,
    descendant: HTMLElement
): HTMLElement | null {

    let current:
        HTMLElement | null =
        descendant;


    while (
        current &&
        current.parentElement &&
        current.parentElement !== parent
    ) {

        current =
            current.parentElement;
    }


    return (
        current?.parentElement === parent
    )
        ? current
        : null;
}


function findBadgeContainer(
    marker: HTMLElement
): HTMLElement | null {

    let current =
        marker.parentElement;


    for (
        let depth = 0;

        current &&
        depth < 12;

        depth++,
        current =
            current.parentElement
    ) {

        const markerChild =
            directChildOf(
                current,
                marker
            );


        if (!markerChild)
            continue;


        let badgeCount =
            0;


        for (
            const child
            of Array.from(
                current.children
            )
        ) {

            if (
                !(child instanceof HTMLElement) ||
                child === markerChild
            ) {
                continue;
            }


            if (
                child.matches(
                    "a,img,svg"
                ) ||

                child.querySelector(
                    "img,svg,[data-pbm-kind],[data-pbm-image-kind]"
                )
            ) {

                badgeCount++;
            }
        }


        if (
            badgeCount > 0
        ) {

            return current;
        }
    }


    return null;
}


function isLastMeadowElement(
    wrapper: HTMLElement
): boolean {


    const images =
        wrapper
            .querySelectorAll<HTMLImageElement>(
                "img"
            );


    for (
        const image
        of Array.from(images)
    ) {

        if (
            image.src
                .toLowerCase()
                .includes(
                    LAST_MEADOW_HASH
                )
        ) {

            return true;
        }
    }


    return false;
}


function getWrapperKind(
    wrapper: HTMLElement
): BadgeKind {


    if (
        isLastMeadowElement(
            wrapper
        )
    ) {

        return "lastMeadow";
    }


    const tagged =
        wrapper.matches(
            "[data-pbm-kind]"
        )

            ? wrapper

            : wrapper.querySelector<HTMLElement>(
                "[data-pbm-kind]"
            );


    const imageTagged =
        wrapper.querySelector<HTMLElement>(
            "[data-pbm-image-kind]"
        );


    const kind =
        tagged?.getAttribute(
            "data-pbm-kind"
        )

        ??

        imageTagged?.getAttribute(
            "data-pbm-image-kind"
        )

        ??

        "other";


    return kind as BadgeKind;
}


function isLocalWrapper(
    wrapper: HTMLElement
): boolean {

    return Boolean(

        wrapper.matches(
            "[data-pbm-local='1']"
        )

        ||

        wrapper.querySelector(
            "[data-pbm-local='1']," +
            "[data-pbm-image-local='1']"
        )

    );
}


function getBadgeImage(
    wrapper: HTMLElement,
    kind: BadgeKind
): HTMLImageElement | null {

    const exact =
        wrapper.querySelector<HTMLImageElement>(
            `img[data-pbm-image-kind="${kind}"]`
        );


    if (exact)
        return exact;


    if (
        wrapper instanceof
        HTMLImageElement
    ) {

        return wrapper;
    }


    return wrapper.querySelector<HTMLImageElement>(
        "img"
    );
}


function applyBadgeOrder(
    wrapper: HTMLElement,
    kind: BadgeKind
) {

    const configured =
        parseOrder(
            settings.store.badgeOrder
        );


    if (
        configured.length === 0
    ) {

        wrapper.style.order =
            wrapper.dataset
                .pbmOrder ?? "";

        return;
    }


    const index =
        configured.indexOf(
            kind
        );


    if (
        index !== -1
    ) {

        wrapper.style.order =
            String(
                index + 1
            );

    } else {


        wrapper.style.order =
            "1000";
    }
}


function applyNitro(
    wrapper: HTMLElement,
    image: HTMLImageElement,
    tier: string
) {

    const src =
        NITRO_IMAGES[
            tier
        ];


    if (!src)
        return;


    saveWrapper(
        wrapper
    );


    saveImage(
        image
    );


    image.onerror = null;


    if (
        image.src !== src
    ) {

        image.src =
            src;
    }


    image.style.width =
        "20px";


    image.style.height =
        "20px";


    image.style.minWidth =
        "20px";


    image.style.minHeight =
        "20px";


    image.style.objectFit =
        "contain";


    image.style.marginLeft =
        "0";


    image.style.marginRight =
        "0";


    image.style.transform =
        "none";
}


function applyBoost(
    image: HTMLImageElement,
    tier: string
) {

    const src =
        BOOST_IMAGES[
            tier
        ];


    if (!src)
        return;


    saveImage(
        image
    );


    image.onerror = null;


    if (
        image.src !== src
    ) {

        image.src =
            src;
    }


    image.style.width =
        "20px";


    image.style.height =
        "20px";


    image.style.minWidth =
        "20px";


    image.style.minHeight =
        "20px";


    image.style.objectFit =
        "contain";


    image.style.marginLeft =
        "0";


    image.style.marginRight =
        "0";


    image.style.transform =
        "none";
}


function processContainer(
    container: HTMLElement,
    marker: HTMLElement
) {

    const markerWrapper =
        directChildOf(
            container,
            marker
        );


    if (
        markerWrapper
    ) {

        markerWrapper.style.display =
            "none";
    }


    const hidden =
        parseSet(
            settings.store
                .hiddenBadges
        );


    const nitroTier =
        String(
            settings.store
                .nitroStyle ??
            "actual"
        );


    const boostTier =
        String(
            settings.store
                .boostStyle ??
            "actual"
        );


    for (
        const child
        of Array.from(
            container.children
        )
    ) {

        if (
            !(child instanceof HTMLElement) ||
            child === markerWrapper
        ) {
            continue;
        }


        const wrapper =
            child;


        const local =
            isLocalWrapper(
                wrapper
            );


        const kind =
            getWrapperKind(
                wrapper
            );


        if (
            kind === "other" &&
            !local
        ) {
            continue;
        }


        saveWrapper(
            wrapper
        );


        applyBadgeOrder(
            wrapper,
            kind
        );


        if (local)
            continue;


        if (
            hidden.has(
                kind
            )
        ) {

            wrapper.style.display =
                "none";

            continue;
        }


        wrapper.style.display =
            wrapper.dataset
                .pbmDisplay ?? "";


        const image =
            getBadgeImage(
                wrapper,
                kind
            );


        if (
            kind === "nitro"
        ) {

            if (!image)
                continue;


            if (
                nitroTier ===
                "actual"
            ) {

                restoreImage(
                    image
                );

            } else {

                applyNitro(
                    wrapper,
                    image,
                    nitroTier
                );
            }


            continue;
        }


        if (
            kind === "boost"
        ) {

            if (!image)
                continue;


            if (
                boostTier ===
                "actual"
            ) {

                restoreImage(
                    image
                );

            } else {

                applyBoost(
                    image,
                    boostTier
                );
            }


            continue;
        }


        if (
            image &&
            image.dataset
                .pbmImageTouched ===
            "1"
        ) {

            restoreImage(
                image
            );
        }
    }
}


function restoreContainer(
    container: HTMLElement,
    marker: HTMLElement
) {

    const markerWrapper =
        directChildOf(
            container,
            marker
        );


    for (
        const child
        of Array.from(
            container.children
        )
    ) {

        if (
            !(child instanceof HTMLElement) ||
            child === markerWrapper
        ) {
            continue;
        }


        restoreWrapper(
            child
        );


        for (
            const image
            of Array.from(
                child.querySelectorAll<HTMLImageElement>(
                    "img"
                )
            )
        ) {

            restoreImage(
                image
            );
        }
    }
}


function SelfMarker() {

    const ref =
        useRef<HTMLSpanElement>(
            null
        );


    const current =
        settings.use([
            "nitroStyle",
            "boostStyle",
            "hiddenBadges",
            "badgeOrder"
        ]);


    useEffect(
        () => {

            const marker =
                ref.current;


            if (!marker)
                return;


            let container:
                HTMLElement | null =
                null;


            let stopped =
                false;


            function update() {

                if (stopped)
                    return;


                if (
                    !container ||
                    !container.isConnected
                ) {

                    container =
                        findBadgeContainer(
                            marker
                        );
                }


                if (!container)
                    return;


                processContainer(
                    container,
                    marker
                );
            }


            const initialTimer =
                window.setTimeout(
                    update,
                    50
                );


            const observer =
                new MutationObserver(
                    update
                );


            observer.observe(
                document.body,
                {
                    childList:
                        true,

                    subtree:
                        true
                }
            );


            const timer =
                window.setInterval(
                    update,
                    250
                );


            return () => {

                stopped =
                    true;


                window.clearTimeout(
                    initialTimer
                );


                window.clearInterval(
                    timer
                );


                observer.disconnect();


                if (
                    container &&
                    container.isConnected
                ) {

                    restoreContainer(
                        container,
                        marker
                    );
                }
            };

        },
        [
            current.nitroStyle,
            current.boostStyle,
            current.hiddenBadges,
            current.badgeOrder
        ]
    );


    return (

        <span
            ref={ref}

            className=
                "vc-pbm-self-marker"

            aria-hidden=
                "true"

            style={{
                display: "none",
                width: 0,
                height: 0
            }}
        />

    );
}


const markerBadge:
    ProfileBadge = {

        id:
            "vc-pbm-self-marker",

        key:
            "vc-pbm-self-marker",

        description:
            "ProfileBadgeManager",

        position:
            BadgePosition.END,

        component:
            SelfMarker,


        shouldShow(
            { userId }: BadgeUserArgs
        ) {

            return (
                UserStore
                    .getCurrentUser()
                    ?.id ===
                userId
            );
        }

    };


function restoreEverything() {

    const wrappers =
        document.querySelectorAll<HTMLElement>(
            '[data-pbm-touched="1"]'
        );


    for (
        const wrapper
        of Array.from(wrappers)
    ) {

        restoreWrapper(
            wrapper
        );
    }


    const images =
        document.querySelectorAll<HTMLImageElement>(
            'img[data-pbm-image-touched="1"]'
        );


    for (
        const image
        of Array.from(images)
    ) {

        restoreImage(
            image
        );
    }
}


export default definePlugin({

    name:
        "ProfileBadgeManager",

    description:
        "Nitro/Boost evolution, badge adding, hiding and ordering.",

    authors: [
        {
            name:
                "slex star",

            id:
                854257747750813697n
        }
    ],


    dependencies: [
        "BadgeAPI"
    ],


    settings,


    settingsAboutComponent:
        BadgeManager,


    patches: [

        {
            find:
                "#{intl::PROFILE_USER_BADGES}",


            replacement: [

                {
                    match:
                        /alt:" ","aria-hidden":!0,src:.{0,50}(\i)\.iconSrc/,


                    replace:
                        "...$self.getBadgeImageProps($1),$&"
                },


                {
                    match:
                        /href:(\i)\.link/,


                    replace:
                        "...$self.getBadgeWrapperProps($1),$&"
                }

            ]

        }

    ],


    getBadgeImageProps(
        badge: BadgeLike
    ) {

        if (!badge)
            return {};


        const kind =
            getBadgeKind(
                badge
            );


        const local =
            String(
                badge.id ?? ""
            ).startsWith(
                LOCAL_PREFIX
            );


        return {

            "data-pbm-image-kind":
                kind,

            "data-pbm-image-local":
                local
                    ? "1"
                    : "0"

        };
    },


    getBadgeWrapperProps(
        badge: BadgeLike
    ) {

        if (!badge)
            return {};


        const kind =
            getBadgeKind(
                badge
            );


        const local =
            String(
                badge.id ?? ""
            ).startsWith(
                LOCAL_PREFIX
            );


        return {

            "data-pbm-kind":
                kind,

            "data-pbm-local":
                local
                    ? "1"
                    : "0"

        };
    },


    start() {

        addProfileBadge(
            localBadgeProvider
        );


        addProfileBadge(
            markerBadge
        );
    },


    stop() {

        restoreEverything();


        removeProfileBadge(
            markerBadge
        );


        removeProfileBadge(
            localBadgeProvider
        );
    }

});
