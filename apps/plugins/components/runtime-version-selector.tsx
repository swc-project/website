"use client";

import { apiClient } from "@/lib/trpc/web-client";
import { useRouter } from "next/navigation";
import { FC, useState } from "react";
import { prerelease } from "semver";
import { Select } from "./select";

export const RuntimeVersionSelector: FC = () => {
    const [runtimes] = apiClient.runtime.list.useSuspenseQuery();
    const [selectedRuntime, setSelectedRuntime] = useState<bigint>();
    const [selectedVersion, setSelectedVersion] = useState<string>();
    const [includePrerelease, setIncludePrerelease] = useState(false);
    const router = useRouter();
    const versions = apiClient.runtime.listVersions.useQuery({
        runtimeId: selectedRuntime ?? BigInt(0),
    });

    const handleRuntimeChange = (runtimeId: string) => {
        if (BigInt(runtimeId) === selectedRuntime) return;
        setSelectedVersion(undefined);
        setSelectedRuntime(BigInt(runtimeId));
    };

    const handleVersionChange = (version: string) => {
        const selected = versions.data?.find((v) => v.version === version);
        setSelectedVersion(version);
        router.push(`/versions/range/${selected?.compatRangeId}`);
    };

    return (
        <div className="flex w-full items-center gap-2">
            <Select
                value={selectedRuntime?.toString()}
                data={runtimes.map((runtime) => ({
                    value: runtime.id.toString(),
                    label: runtime.name,
                }))}
                onChange={handleRuntimeChange}
                type="runtime"
            />
            <Select
                value={selectedVersion}
                onChange={handleVersionChange}
                disabled={!selectedRuntime}
                data={
                    versions.data
                        ?.filter(
                            ({ version }) =>
                                includePrerelease || !prerelease(version)
                        )
                        .map(({ version }) => ({
                            value: version,
                            label: version,
                        })) ?? []
                }
                filterKey={includePrerelease ? "all" : "stable"}
                filter={(version, search) => {
                    const query = search.trim().toLowerCase();
                    const candidate = version.toLowerCase();
                    if (candidate === query) return 1;
                    return candidate.includes(query) ? 0.5 : 0;
                }}
                footer={
                    <label className="flex items-center gap-2 border-t p-2 text-sm">
                        <input
                            type="checkbox"
                            checked={includePrerelease}
                            onChange={(event) => {
                                const checked = event.target.checked;
                                setIncludePrerelease(checked);
                                if (
                                    !checked &&
                                    selectedVersion &&
                                    prerelease(selectedVersion)
                                ) {
                                    setSelectedVersion(undefined);
                                }
                            }}
                        />
                        Include prerelease versions
                    </label>
                }
                type="version"
            />
        </div>
    );
};
