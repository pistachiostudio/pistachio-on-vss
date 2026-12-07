# VSS のバージョンは固定する(latest だと破壊的変更がそのまま本番に入るため)
# 上げるときは VSS_VERSION と VSS_SHA256_* を一緒に更新する
# (ハッシュは gh api repos/veltiosoft/vss/releases/tags/<版> -q '.assets[] | "\(.name) \(.digest)"' で見られる)
VSS_VERSION ?= v2026.12.0
VSS_RELEASE_URL = https://github.com/veltiosoft/vss/releases/download/$(VSS_VERSION)
VSS_SHA256_LINUX_AMD64 ?= 778603a07120eabcad5c219eba278dddf2ed616239d446d58137d170be5eb31c
VSS_SHA256_DARWIN_ARM64 ?= deb22efe0733cd70333216c220ccb4994055f077b8f2f58f34c13ff2064a60ff
VSS_SHA256_WINDOWS_AMD64 ?= 42877abc2a0b803b81d26d3fad5301ebf2629c66a660b6315a4898b7eb0f64d4

clean:
	rm -rf ./vss_* ./vss

# 2026.x のアーカイブには LICENSE と THIRD_PARTY_NOTICES.md も入っている。
# ルートに展開するとページとして公開されるので、本体だけ取り出す

# for linux (this is what CI uses)
setup: clean
	curl -fsSLO $(VSS_RELEASE_URL)/vss_linux_amd64.tar.gz
	echo "$(VSS_SHA256_LINUX_AMD64)  vss_linux_amd64.tar.gz" | sha256sum -c -
	tar -xvf vss_linux_amd64.tar.gz vss
	chmod +x vss

setup-win: clean
	curl -fsSLO $(VSS_RELEASE_URL)/vss_windows_amd64.zip
	echo "$(VSS_SHA256_WINDOWS_AMD64)  vss_windows_amd64.zip" | sha256sum -c -
	unzip -o vss_windows_amd64.zip vss.exe

# for local dev on Apple Silicon Macs
setup-mac: clean
	curl -fsSLO $(VSS_RELEASE_URL)/vss_darwin_arm64.tar.gz
	echo "$(VSS_SHA256_DARWIN_ARM64)  vss_darwin_arm64.tar.gz" | shasum -a 256 -c -
	tar -xvf vss_darwin_arm64.tar.gz vss
	chmod +x vss

# v2026.10.1 から vss build が dist/.gitignore を作る。Pages は隠しファイルも上げるので消しておく
build:
	./vss build
	rm -f dist/.gitignore
