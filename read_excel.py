import pandas as pd
import warnings
warnings.filterwarnings('ignore')

pd.set_option('display.max_rows', None)
pd.set_option('display.max_columns', None)
pd.set_option('display.width', 1000)
pd.set_option('display.max_colwidth', None)

file_path = r"C:\Users\LOQ\Downloads\Reporte de servicio TESALIA.xlsx"
try:
    xl = pd.ExcelFile(file_path)
    print("Sheets:", xl.sheet_names)
    for sheet in xl.sheet_names:
        print(f"\n--- Sheet: {sheet} ---")
        df = xl.parse(sheet, header=None)
        df = df.dropna(how='all').dropna(axis=1, how='all')
        print(df.to_string())
except Exception as e:
    print("Error:", e)
