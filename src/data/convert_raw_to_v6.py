import json
import re
import os


def slugify(text: str) -> str:
    text = str(text).lower()
    text = re.sub(r'[^a-z0-9\s-]', '', text)
    text = re.sub(r'[\s_-]+', '-', text)
    return text.strip('-')


def transform_to_v6_matrix(raw_data_list):
    industry_knowledge_map = {}

    for item in raw_data_list:
        industry_name = item.get("industry", "General Industrial")
        industry_slug = slugify(industry_name)
        company = item.get("company", "OEM Partner")

        if industry_slug not in industry_knowledge_map:
            industry_knowledge_map[industry_slug] = {
                "industryTitle": industry_name,
                "defaultPayload": {
                    "name": f"{industry_name} Custom Manufacturing Solutions",
                    "app": f"Advanced applications in {industry_name}",
                    "pain": f"Precision tooling, DFM optimization, and material selection challenges in {industry_name}."
                },
                "subsystems": {}
            }

        desc_raw = item.get("description", company)
        subsystem_slug = slugify(desc_raw[:30])
        industry_knowledge_map[industry_slug]["subsystems"][subsystem_slug] = {
            "name": f"{item.get('description')} ({company} Supply Chain)",
            "app": item.get("industry"),
            "pain": (
                f"Required materials: {', '.join(item.get('key_materials', []))}. "
                f"Key processes: {', '.join(item.get('key_processes', []))}. "
                f"Target intents: {'; '.join(item.get('long_tail_keywords', []))}"
            )
        }

    return {"industryKnowledgeMap": industry_knowledge_map}


def main():
    # ========= 全部硬编码绝对路径 Windows r""原始字符串 =========
    BASE_FOLDER = r"E:\nexmold-v2\src\data"
    input_file = os.path.join(BASE_FOLDER, "raw_clients_396.json")
    output_file = os.path.join(BASE_FOLDER, "industryData.json")

    os.makedirs(BASE_FOLDER, exist_ok=True)

    print(f"📂 基础目录: {BASE_FOLDER}")
    print(f"📥输入文件完整路径: {input_file}")
    print(f"📤输出文件完整路径: {output_file}")

    if not os.path.exists(input_file):
        print(f"❌找不到输入文件 {input_file}")
        return

    with open(input_file, "r", encoding="utf-8") as f:
        raw_list = json.load(f)

    print(f"\n✅ 读取原始数据，共 {len(raw_list)} 条公司记录")
    result_payload = transform_to_v6_matrix(raw_list)

    with open(output_file, "w", encoding="utf-8") as fw:
        json.dump(result_payload, fw, ensure_ascii=False, indent=2)

    print(f"\n🎉 转换完成！")
    print(f"✅ 文件已经写入到：{output_file}")
    print(f"📊 生成行业大类数量: {len(result_payload['industryKnowledgeMap'])}")


if __name__ == "__main__":
    main()
